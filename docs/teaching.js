// Step-based teaching layer. A scripted workbench snapshot is independent of free exploration.
export const guideTraces={
 '03-offset':[ ['open','read','select','read'],['dup','read','select','read'],['dup','read','seek4','pread','read'],['dup','seek4','read','close','unlink','read']],
 '04-links':[null,null,['unlink','read'],['unlink','close']],
 '05-buffer':[null,['printf'],null,['printf','flush','sync']],
 '10-masks':[['check','send','pause'],['block','check','send'],['block','check','suspend','send'],['block','check','send','suspend']],
 '11-cond':[['wa','wb'],['wa','wb','put'],['wa','wb','put','a','b'],['wa','wb','close','a','b']],
 '14-poll':[['poll'],['send','poll'],['send','poll','read','poll'],null],
 '15-pipes':[[],['close'],['write','write'],['write','close','close','read','read']],
 '16-transfer':[['recv','parse'],['recv','recv','parse'],['recv','recv','recv','parse','parse'],null],
 '17-rights':[[],['send'],['readS','send','readR'],['send','closeS','readR']],
 '18-vmin':[null,['time','start','byte'],['start','tick','byte','tick','tick'],null],
 '20-recovery':[[],['append'],['append','sync'],['append','sync','index','append','crash']],
 '21-uncertain':[['submit'],['submit','claim'],['submit','claim','send'],['submit','claim','send','query']]
};
