"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";

 async function post(path:string,body:Record<string,string>){
  const response=await fetch("/api/auth/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok||!result.success){
   if(result.error==="EMAIL_ALREADY_EXISTS"||result.error==="EMAIL_ALREADY_VERIFIED")throw Error("إذا كان لديك حساب، سجّل الدخول بالبريد نفسه لربط الطلب.");
   if(response.status===429)throw Error("محاولات كثيرة. حاول لاحقاً.");
   throw Error(path==="verify-email/confirm"?"راجع رمز التحقق أو اطلب رمزاً جديداً.":"تعذّر إكمال الخطوة. طلبك محفوظ.");
  }
  return result;
 }

type Progress={step:"password"|"send"|"code";message:string};
export async function startAccount(name:string,email:string,password:string):Promise<Progress>{
 let step:Progress["step"]="password";
 try{
  const [firstName,...rest]=name.trim().split(/\s+/);
  await post("register",{email,firstName,lastName:rest.join(" "),role:"CUSTOMER",password});
  step="send";
  await post("verify-email/request",{email});
  return {step:"code",message:"أدخل الرمز المرسل إلى بريدك."};
 }catch(err){return {step,message:err instanceof Error?err.message:"تعذّر الاتصال. طلبك محفوظ."};}
}

export default function GuestRequestAccount({name,email,reference,progress}:{name:string;email:string;reference:string;progress?:Progress}){
 const [step,setStep]=useState<"password"|"send"|"code">(progress?.step??"password");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState(progress?.message??"");
 const next="/my-requests?reference="+encodeURIComponent(reference)+"&linkTravel=1";
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy)return;
  const form=new FormData(event.currentTarget);
  setBusy(true);setMessage("");
  try{
   if(step==="code"&&form.get("code")){
    const result=await post("verify-email/confirm",{email,code:String(form.get("code")).trim()});
    if(result.data?.sessionCreated)window.location.assign(next);
    else setMessage("سجّل الدخول بالبريد المؤكد لربط الطلب.");
    return;
   }
   if(step==="password"){
    const result=await startAccount(name,email,String(form.get("password")));
    setStep(result.step);setMessage(result.message);return;
   }
   await post("verify-email/request",{email});
   setStep("code");setMessage("أدخل الرمز المرسل إلى بريدك.");
  }catch(err){setMessage(err instanceof Error?err.message:"تعذّر الاتصال. طلبك محفوظ.");}
  finally{setBusy(false);}
 }
 return <div className="mt-4 border-t border-emerald-900/20 pt-3 text-sm">
  {step==="password"&&<p>لمتابعة الطلب من أي جهاز، أنشئ حساباً اختيارياً باسمك وبريدك <bdi>{email}</bdi> أو ادخل بحسابك المؤكد بنفس البريد.</p>}
   <form onSubmit={submit} className="mt-3 grid gap-2">
    {step==="password"&&<label>كلمة مرور جديدة (8 خانات على الأقل، حرف إنجليزي ورقم)
     <input name="password" autoComplete="new-password" type="password" required minLength={8} maxLength={72} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" className="block w-full rounded-lg border bg-white p-3"/>
    </label>}
    {step==="code"&&<label>رمز التحقق
     <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} className="block w-full rounded-lg border bg-white p-3"/>
    </label>}
    <button disabled={busy} className="rounded-lg bg-[#0D3B34] p-3 font-bold text-white">{busy?"لحظة…":step==="code"?"تأكيد البريد وربط الطلب":step==="send"?"إرسال الرمز":"إنشاء الحساب وإرسال الرمز"}</button>
    {step==="code"&&<button type="button" disabled={busy} onClick={()=>{setStep("send");setMessage("");}}>طلب رمز جديد</button>}
    <span role="status">{message}</span>
   </form>
  <Link className="mt-2 block underline" href={"/login?next="+encodeURIComponent(next)}>تسجيل الدخول وربط الطلب</Link>
 </div>;
}
