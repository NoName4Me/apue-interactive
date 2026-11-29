// Small, dependency-free lexical highlighter for the course's C, Python and shell snippets.
// Escape every token, preserve source byte-for-byte (including nested heredoc languages).
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const set=s=>new Set(s.split(/\s+/));
const keywords={c:set('auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while _Alignas _Alignof _Atomic _Generic _Noreturn _Static_assert _Thread_local'),python:set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'),shell:set('if then elif else fi for while until do done case esac in function select time return exit export unset local trap set shift break continue wait exec')};
const types=set('void char short int long float double signed unsigned _Bool bool FILE size_t ssize_t off_t pid_t uid_t gid_t mode_t time_t clock_t sig_atomic_t sigset_t pthread_t pthread_mutex_t pthread_cond_t pthread_attr_t socklen_t uint8_t uint16_t uint32_t uint64_t intptr_t uintptr_t');
const cmds=set('cc gcc clang make python python3 sh bash cat printf echo ls cd pwd mkdir rm ln chmod chown umask id uname ps grep sed awk cut head tail sort uniq wc dd od hexdump strace dtruss lsof getconf getent stty sleep kill jobs fg bg read test command file ldd otool date ipcs nice ulimit mktemp touch diff env true false');
export function detectLanguage(source,hint=''){
 const h=hint.toLowerCase(),s=String(source);
 if(/^(c|python|shell|sh|bash|py)(\s|$|\/)/.test(h))return h.startsWith('c')?'c':h.startsWith('py')?'python':'shell';
 if(/^\s*(?:python3?\b|cat\s+>|cc\s|gcc\s|clang\s|#\s*(?:Linux|macOS|Run|Observe)|#!\/|(?:ls|cd|printf|echo|ps|sleep|id|uname|stty|dd|time|test|command|mkdir|rm|ln|chmod|getconf|ipcs|nice|ulimit|file|who)\s)/m.test(s)&& !/^\s*#include\b/m.test(s))return 'shell';
 if(/<<-?\s*['"]?\w+['"]?/.test(s))return 'shell';
 if(/^\s*(?:import |from \w+ import |def |class |with .+:)/m.test(s))return 'python';
 if(/#include|\/\*|;\s*(?:\n|$|})|\b(?:int|void|struct|size_t|ssize_t|pid_t|FILE)\s+[*\w]/.test(s))return 'c';
 return 'shell';
}
const token=(kind,s)=>kind?'<span class="syn-'+kind+'">'+esc(s)+'</span>':esc(s);
function lex(s,lang){
 const re=lang==='c'?/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|^[ \t]*#[ \t]*\w+|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)[uUlLfF]*\b|[A-Za-z_]\w*|[^\s\w]|\s+/gm:lang==='python'?/#[^\n]*|"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|(?:[rRbBfFuU]{0,2})(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|\b(?:0[xX][a-fA-F0-9]+|\d+(?:\.\d+)?)\b|[A-Za-z_]\w*|[^\s\w]|\s+/g:/#[^\n]*|"(?:\\[\s\S]|[^"\\])*"|'[^']*'|\$\{[^}]*\}|\$[A-Za-z_]\w*|\$[0-9?$!#@*]|\b\d+(?:\.\d+)?\b|[A-Za-z_][\w-]*|[^\s\w]|\s+/g;
 let out='',last=0;for(const m of s.matchAll(re)){const x=m[0];out+=esc(s.slice(last,m.index));last=m.index+x.length;let k='';
 if(lang==='c'&&(/^\/[/*]/.test(x)))k='comment';
 else if(lang!=='c'&&x.startsWith('#'))k='comment';
 else if(lang==='c'&&/^\s*#/.test(x))k='directive';
 else if(/^['"]/.test(x)||lang==='python'&&/^[rRbBfFuU]{1,2}['"]/.test(x))k='string';
 else if(/^\d/.test(x))k='number';
 else if(keywords[lang].has(x))k='keyword';
 else if(lang==='c'&&(types.has(x)||/_t$/.test(x)))k='type';
 else if(lang==='shell'&&x.startsWith('$'))k='variable';
 else if(lang==='shell'&&cmds.has(x))k='function';
 else if(/^(?:NULL|true|false|True|False|None|[A-Z_][A-Z_0-9]{1,})$/.test(x))k='constant';
 else if(/^[A-Za-z_]\w*$/.test(x)&&/^\s*\(/.test(s.slice(last)))k='function';
 out+=token(k,x);}
 return out+esc(s.slice(last));
}
export function highlight(source,lang=detectLanguage(source)){
 const s=String(source);if(lang!=='shell')return lex(s,lang);
 // Course labs use quoted, named heredocs. Infer nested grammar from command/file
 // and leave delimiters and surrounding shell commands in the shell grammar.
 const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];let out='',buf='',inside=null;
 for(const line of lines){if(inside){if(line.trim()===inside.end){out+=(inside.lang==='plain'?esc(buf):lex(buf,inside.lang))+token('directive',line);buf='';inside=null}else buf+=line;continue}
 const h=line.match(/<<-?\s*['"]?([A-Za-z_]\w*)['"]?/);
 if(h){out+=lex(line,'shell');const nested=/\.c\b/.test(line)?'c':/python|\.py\b/.test(line)||h[1]==='PY'?'python':/\.sh\b/.test(line)?'shell':'plain';inside={end:h[1],lang:nested};continue}out+=lex(line,'shell');}
 if(inside)out+=inside.lang==='plain'?esc(buf):lex(buf,inside.lang);return out;
}
