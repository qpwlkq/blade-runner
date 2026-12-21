export const makers={
 openai:['OpenAI','openai','OA','#147c61','开放人工智能'],
 anthropic:['Anthropic','claude','A','#c45230','Claude 克劳德'],
 deepseek:['DeepSeek','deepseek','D','#295eda','深度求索 深度探索'],
 google:['Google','google-gemini','G','#256ac6','Google DeepMind 谷歌'],
 qwen:['Qwen','qwen','Q','#6546ca','通义千问 阿里 Alibaba'],
 meta:['Meta','meta','M','#2366c2','Facebook FAIR 脸书'],
 xai:['Grok','grok','X','#46474b','xAI SpaceXSI'],
 kimi:['Kimi',null,'K','#2749ae','月之暗面 Moonshot AI'],
 glm:['智谱',null,'Z.','#3546c4','Z.ai zai 智谱 清华 THUDM ChatGLM'],
 minimax:['MiniMax',null,'M⁺','#a8416d','稀宇科技'],
 mistral:['Mistral',null,'M','#bb480e','法国 Mistral AI']
}
export const snapshot='2026-12-21'
export function csvData(rows) {
 const table=[['日期','机构或品牌','模型','系列','发布类型','主题','摘要','说明','资料链接','标识'],...rows.map(e=>[e.date,makers[e.org][0],e.name,e.line,e.kind,e.tag,e.lead,e.body,e.url,e.id])]
 return '\uFEFF'+table.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
