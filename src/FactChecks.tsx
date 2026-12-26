import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { ExternalLink, FileSearch, Send } from 'lucide-react';

type Source = { label?: string; publisher?: string; url: string };
type FactCheck = { id: string; claim: string; summary: string; verdict: string; methodology: string; sources: Source[]; checked_at: string };

const labels: Record<string, {en:string;hi:string}> = {
  verified:{en:'Verified',hi:'सत्यापित'}, false:{en:'False',hi:'गलत'},
  misleading:{en:'Misleading',hi:'भ्रामक'}, unverified:{en:'Unverified',hi:'असत्यापित'},
  not_enough_evidence:{en:'Not enough evidence',hi:'पर्याप्त सबूत नहीं'}
};

export default function FactChecks({ userId, lang }: { userId: string | null; lang: 'en'|'hi' }) {
  const hi = lang === 'hi';
  const [items,setItems] = useState<FactCheck[]>([]);
  const [claim,setClaim] = useState('');
  const [context,setContext] = useState('');
  const [sourceUrl,setSourceUrl] = useState('');
  const [status,setStatus] = useState('');
  const [busy,setBusy] = useState(false);

  const load = async () => {
    if (!supabase) return;
    const {data,error} = await supabase.from('fact_checks').select('*').order('checked_at',{ascending:false}).limit(30);
    if (!error) setItems((data || []) as FactCheck[]);
  };
  useEffect(()=>{ void load(); },[]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !userId) { setStatus(hi?'दावा भेजने के लिए पहले साइन इन करें।':'Sign in to submit a claim.'); return; }
    if (claim.trim().length < 15) { setStatus(hi?'दावा कम से कम 15 अक्षरों का लिखें।':'Please enter a claim of at least 15 characters.'); return; }
    if (sourceUrl.trim() && !/^https:\/\//i.test(sourceUrl.trim())) { setStatus(hi?'स्रोत का लिंक https:// से शुरू होना चाहिए।':'Source links must begin with https://.'); return; }
    setBusy(true); setStatus('');
    const {error} = await supabase.from('fact_check_submissions').insert({user_id:userId,claim:claim.trim(),context:context.trim(),source_url:sourceUrl.trim() || null});
    setBusy(false);
    if (error) setStatus(error.message);
    else { setClaim(''); setContext(''); setSourceUrl(''); setStatus(hi?'दावा समीक्षा के लिए भेज दिया गया है।':'Claim submitted for editorial review.'); }
  };

  return <section className="factcheck-section" id="fact-checks">
    <div className="factcheck-head">
      <div><div className="eyebrow dark"><FileSearch size={14}/> {hi?'तथ्य-जाँच':'EVIDENCE DESK'}</div>
      <h2>{hi?'दावे जाँचें। सबूत देखें।':'Check claims. Follow the evidence.'}</h2>
      <p>{hi?'हर प्रकाशित जाँच में स्रोत, तरीका और जाँच की तारीख दिखाई जाएगी।':'Every published check shows its sources, method and review date.'}</p></div>
      <span className="factcheck-tag">{hi?'स्रोत आधारित':'SOURCE-LED'}</span>
    </div>
    <div className="factcheck-method">
      <b>{hi?'हमारी जाँच प्रक्रिया':'How JanVox checks a claim'}</b>
      <ol>
        <li>{hi?'दावे को स्पष्ट और जाँचने योग्य रूप में लिखते हैं।':'Define the exact, checkable claim.'}</li>
        <li>{hi?'मूल दस्तावेज़ और प्राथमिक स्रोत पहले देखते हैं।':'Prioritise original documents and primary sources.'}</li>
        <li>{hi?'दूसरे विश्वसनीय स्रोतों से पुष्टि करते हैं।':'Cross-check with independent reliable sources.'}</li>
        <li>{hi?'निष्कर्ष, सीमाएँ और सुधार का रिकॉर्ड प्रकाशित करते हैं।':'Publish the verdict, limitations and correction history.'}</li>
      </ol>
      <p>{hi?'किसी दावे को सिर्फ रिपोर्ट होने से गलत नहीं माना जाएगा। पर्याप्त सबूत न हों तो ऐसा साफ लिखा जाएगा।':'A report alone never makes a claim false. If evidence is insufficient, we say so.'}</p>
    </div>
    <div className="factcheck-list">
      {items.length===0 ? <div className="factcheck-empty">{hi?'अभी कोई fact-check प्रकाशित नहीं हुआ है। नीचे किसी दावे को जाँच के लिए भेजें।':'No fact-checks have been published yet. Submit a claim below for review.'}</div> :
      items.map(item=><article className="factcheck-card" key={item.id}>
        <div className="factcheck-card-top"><span className={'verdict verdict-'+item.verdict}>{labels[item.verdict]?.[lang] || item.verdict}</span><time>{new Date(item.checked_at).toLocaleDateString(hi?'hi-IN':'en-IN')}</time></div>
        <h3>{item.claim}</h3><p>{item.summary}</p>
        <details><summary>{hi?'जाँच का तरीका और स्रोत':'Methodology & sources'}</summary><p>{item.methodology}</p><ul>{(item.sources||[]).map((s,i)=><li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.label || s.publisher || s.url}<ExternalLink size={12}/></a></li>)}</ul></details>
      </article>)}
    </div>
    <form className="factcheck-submit" onSubmit={submit}>
      <h3>{hi?'किसी दावे की जाँच का अनुरोध करें':'Request a fact-check'}</h3>
      <p>{hi?'सार्वजनिक दावा लिखें। संभव हो तो मूल स्रोत भी दें। हर अनुरोध प्रकाशित होगा, इसकी गारंटी नहीं है।':'Submit a public claim and, if possible, its original source. Submission does not guarantee publication.'}</p>
      <label>{hi?'जाँचने योग्य दावा':'Claim to check'}</label>
      <textarea required minLength={15} maxLength={2000} value={claim} onChange={e=>setClaim(e.target.value)} placeholder={hi?'दावा ज्यों का त्यों लिखें…':'Paste the exact public claim…'}/>
      <label>{hi?'संदर्भ (वैकल्पिक)':'Context (optional)'}</label>
      <textarea maxLength={3000} value={context} onChange={e=>setContext(e.target.value)} placeholder={hi?'कहाँ देखा, किस तारीख को…':'Where you saw it, date, relevant context…'}/>
      <label>{hi?'मूल स्रोत का लिंक (वैकल्पिक)':'Original source URL (optional)'}</label>
      <input type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://…"/>
      <button className="primary small" disabled={busy || !userId}><Send size={14}/>{busy?'…':hi?'जाँच के लिए भेजें':'Submit for review'}</button>
      {!userId && <small>{hi?'अनुरोध भेजने के लिए साइन इन करें।':'Sign in to submit a request.'}</small>}
      {status && <div className="status" role="status">{status}</div>}
    </form>
  </section>;
}
