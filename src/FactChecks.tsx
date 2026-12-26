import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { ExternalLink, FileSearch, Send } from 'lucide-react';

type Source = { label?: string; publisher?: string; url: string };
type FactCheck = { id: string; claim: string; summary: string; verdict: string; methodology: string; sources: Source[]; checked_at: string };
type Submission = { id:string; claim:string; context:string; source_url:string|null; created_at:string; status:string };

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
  const [reviewer,setReviewer] = useState(false);
  const [pending,setPending] = useState<Submission[]>([]);
  const [selectedId,setSelectedId] = useState('');
  const [reviewVerdict,setReviewVerdict] = useState('verified');
  const [reviewSummary,setReviewSummary] = useState('');
  const [reviewMethod,setReviewMethod] = useState('');
  const [reviewUrl,setReviewUrl] = useState('');
  const [reviewSourceLabel,setReviewSourceLabel] = useState('');

  const load = async () => {
    if (!supabase) return;
    const {data,error} = await supabase.from('fact_checks').select('*').order('checked_at',{ascending:false}).limit(30);
    if (!error) setItems((data || []) as FactCheck[]);
    if (userId) {
      const role = await supabase.from('fact_check_reviewers').select('user_id').eq('user_id',userId).maybeSingle();
      const isReviewer = !!role.data;
      setReviewer(isReviewer);
      if (isReviewer) {
        const queue = await supabase.from('fact_check_submissions').select('id,claim,context,source_url,created_at,status').in('status',['pending','in_review']).order('created_at',{ascending:true});
        if (!queue.error) setPending((queue.data || []) as Submission[]);
      } else setPending([]);
    } else { setReviewer(false); setPending([]); }
  };
  useEffect(()=>{ void load(); },[userId]);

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

  const selected = pending.find(x=>x.id===selectedId);
  const publishSelected = async () => {
    if (!supabase || !selected) return;
    if (reviewSummary.trim().length<20 || reviewMethod.trim().length<20 || !/^https:\/\//i.test(reviewUrl.trim())) { setStatus(hi?'प्रकाशित करने के लिए सारांश, जाँच का तरीका और https स्रोत ज़रूरी हैं।':'A summary, methodology and https source are required to publish.'); return; }
    setBusy(true);
    const created = await supabase.from('fact_checks').insert({claim:selected.claim,summary:reviewSummary.trim(),verdict:reviewVerdict,methodology:reviewMethod.trim(),sources:[{label:reviewSourceLabel.trim()||'Primary source',url:reviewUrl.trim()}],checked_at:new Date().toISOString()}).select('id').maybeSingle();
    if (created.error) { setStatus(created.error.message); setBusy(false); return; }
    const updated = await supabase.from('fact_check_submissions').update({status:'published'}).eq('id',selected.id);
    setBusy(false);
    if (updated.error) setStatus(updated.error.message); else { setStatus(hi?'Fact-check प्रकाशित हो गया।':'Fact-check published.'); setSelectedId(''); setReviewSummary(''); setReviewMethod(''); setReviewUrl(''); await load(); }
  };
  const declineSelected = async () => {
    if (!supabase || !selected) return;
    setBusy(true); const {error}=await supabase.from('fact_check_submissions').update({status:'declined'}).eq('id',selected.id); setBusy(false);
    setStatus(error?error.message:(hi?'अनुरोध बंद कर दिया गया।':'Request marked as declined.')); if(!error){setSelectedId('');await load();}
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
    {reviewer && <section className="reviewer-tools"><div><b>{hi?'संपादकीय समीक्षा कतार':'Editorial review queue'}</b><p>{hi?'प्रकाशित करने से पहले मूल स्रोत जाँचें।':'Check original sources before publishing a verdict.'}</p></div>{pending.length===0?<p>{hi?'कोई लंबित दावा नहीं।':'No pending claims.'}</p>:<><div className="review-queue">{pending.map(x=><button type="button" key={x.id} className={selectedId===x.id?'selected':''} onClick={()=>{setSelectedId(x.id);setReviewUrl(x.source_url||'');setReviewSummary('');setReviewMethod('');}}>{x.claim}<small>{new Date(x.created_at).toLocaleDateString()}</small></button>)}</div>{selected&&<div className="review-editor"><h4>{selected.claim}</h4>{selected.context&&<p>{selected.context}</p>}<label>Verdict</label><select value={reviewVerdict} onChange={e=>setReviewVerdict(e.target.value)}><option value="verified">Verified</option><option value="false">False</option><option value="misleading">Misleading</option><option value="unverified">Unverified</option><option value="not_enough_evidence">Not enough evidence</option></select><label>Evidence summary</label><textarea value={reviewSummary} onChange={e=>setReviewSummary(e.target.value)} maxLength={4000}/><label>Methodology and limitations</label><textarea value={reviewMethod} onChange={e=>setReviewMethod(e.target.value)} maxLength={4000}/><label>Source title</label><input value={reviewSourceLabel} onChange={e=>setReviewSourceLabel(e.target.value)}/><label>Primary source URL (https)</label><input type="url" value={reviewUrl} onChange={e=>setReviewUrl(e.target.value)}/><div className="review-actions"><button type="button" className="primary small" disabled={busy} onClick={publishSelected}>{hi?'जाँच प्रकाशित करें':'Publish fact-check'}</button><button type="button" className="outline small" disabled={busy} onClick={declineSelected}>{hi?'अस्वीकार':'Decline request'}</button></div></div>}</>}</section>}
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
