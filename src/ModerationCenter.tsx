import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type ReportRow={id:string;contribution_id:string;reporter_id:string;reason:string;created_at:string;status:string;contributions?:{body?:string}|null};
type AppealRow={id:string;user_id:string;message:string;created_at:string;status:string};

export default function ModerationCenter({userId,lang}:{userId:string|null;lang:'en'|'hi'}) {
 const hi=lang==='hi';
 const [reviewer,setReviewer]=useState(false);
 const [reports,setReports]=useState<ReportRow[]>([]);
 const [appeals,setAppeals]=useState<AppealRow[]>([]);
 const [status,setStatus]=useState('');
 const [busy,setBusy]=useState(false);
 const load=async()=>{
  if(!supabase||!userId){setReviewer(false);return;}
  const role=await supabase.from('fact_check_reviewers').select('user_id').eq('user_id',userId).maybeSingle();
  setReviewer(!!role.data);
  if(!role.data)return;
  const [r,a]=await Promise.all([
   supabase.from('reports').select('id,contribution_id,reporter_id,reason,created_at,status,contributions(body)').eq('status','pending').order('created_at',{ascending:true}),
   supabase.from('moderation_appeals').select('id,user_id,message,created_at,status').eq('status','pending').order('created_at',{ascending:true})
  ]);
  if(!r.error)setReports((r.data||[]) as unknown as ReportRow[]);
  if(!a.error)setAppeals((a.data||[]) as AppealRow[]);
 };
 useEffect(()=>{void load();},[userId]);
 if(!reviewer)return null;
 const reviewReport=async(id:string,contributionId:string,hide:boolean)=>{
  if(!supabase||!userId)return;setBusy(true);
  if(hide){const hidden=await supabase.from('contributions').update({is_hidden:true}).eq('id',contributionId);if(hidden.error){setStatus(hidden.error.message);setBusy(false);return;}}
  const {error}=await supabase.from('reports').update({status:hide?'actioned':'reviewed',reviewed_by:userId,reviewed_at:new Date().toISOString(),review_note:hide?'Contribution hidden after review':'Reviewed; no removal action'}).eq('id',id);
  setBusy(false);setStatus(error?error.message:(hi?'रिपोर्ट पर कार्रवाई दर्ज हुई।':'Report review saved.'));if(!error)await load();
 };
 const reviewAppeal=async(item:AppealRow,accept:boolean)=>{
  if(!supabase)return;setBusy(true);
  const {error}=await supabase.from('moderation_appeals').update({status:accept?'accepted':'rejected'}).eq('id',item.id);
  if(!error&&accept){const reset=await supabase.from('user_moderation').update({strike_count:0,suspended:false,suspended_at:null}).eq('user_id',item.user_id);if(reset.error){setStatus(reset.error.message);setBusy(false);return;}}
  setBusy(false);setStatus(error?error.message:(hi?'अपील की समीक्षा पूरी हुई।':'Appeal review completed.'));if(!error)await load();
 };
 return <section className="moderation-center">
  <div className="eyebrow dark">{hi?'सुरक्षा समीक्षा':'SAFETY REVIEW'}</div>
  <h3>{hi?'Moderation queue':'Moderation queue'}</h3>
  <p>{hi?'रिपोर्ट और अपील को संदर्भ देखकर जाँचें।':'Review reports and appeals in context. Hide content only after human review.'}</p>
  <h4>{hi?'लंबित रिपोर्ट':'Pending reports'} ({reports.length})</h4>
  {reports.length===0?<small>{hi?'कोई लंबित रिपोर्ट नहीं।':'No pending reports.'}</small>:reports.map(x=><article className="moderation-item" key={x.id}><b>{x.contributions?.body||'Contribution unavailable'}</b><p>{x.reason}</p><small>{new Date(x.created_at).toLocaleString()}</small><div><button className="primary small" disabled={busy} onClick={()=>reviewReport(x.id,x.contribution_id,true)}>{hi?'पोस्ट छिपाएँ':'Hide contribution'}</button><button className="outline small" disabled={busy} onClick={()=>reviewReport(x.id,x.contribution_id,false)}>{hi?'समीक्षा पूरी':'Mark reviewed'}</button></div></article>)}
  <h4>{hi?'लंबित अपील':'Pending appeals'} ({appeals.length})</h4>
  {appeals.length===0?<small>{hi?'कोई लंबित अपील नहीं।':'No pending appeals.'}</small>:appeals.map(x=><article className="moderation-item" key={x.id}><p>{x.message}</p><small>User ID: {x.user_id} · {new Date(x.created_at).toLocaleString()}</small><div><button className="primary small" disabled={busy} onClick={()=>reviewAppeal(x,true)}>{hi?'अपील स्वीकारें और strikes हटाएँ':'Accept appeal & restore account'}</button><button className="outline small" disabled={busy} onClick={()=>reviewAppeal(x,false)}>{hi?'अस्वीकार':'Reject appeal'}</button></div></article>)}
  {status&&<p role="status">{status}</p>}
 </section>;
}
