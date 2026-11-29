// Step-based teaching layer. A scripted workbench snapshot is independent of free exploration.
export const guideTraces={
 '03-offset':[ ['open','read','select','read'],['dup','read','select','read'],['dup','read','seek','pread','read'],['dup','read','close','unlink','read']],
 '04-links':[[],['dup'],['unlink','read'],['unlink','close']],
 '05-buffer':[['printf'],['printf','flush'],['printf','flush'],['printf','flush','sync']],
 '10-masks':[['check','send','pause'],['block','check','send'],['block','check','suspend','send'],['block','check','send','suspend']],
 '11-cond':[['wa','wb'],['wa','wb','put'],['wa','wb','put','a','b'],['wa','wb','close','a','b']],
 '14-poll':[['poll'],['send','poll'],['send','poll','read','poll'],['send','poll','drain']],
 '15-pipes':[[],['close'],['write','write'],['write','close','close','read','read']],
 '16-transfer':[['a'],['a'],['a','rest','parse'],['a','rest','parse','parse']],
 '17-rights':[[],['send'],['readS','send','readR'],['send','closeS','readR']],
 '18-vmin':[[],['time','start','byte'],['start','tick','byte','tick','tick'],['min','start','tick','tick']],
 '20-recovery':[[],['append'],['append','sync'],['append','sync','index','append','crash']],
 '21-uncertain':[['submit'],['submit','claim'],['submit','claim','send'],['submit','claim','send','query']]
};
