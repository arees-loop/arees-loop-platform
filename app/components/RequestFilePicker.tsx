"use client";
export default function RequestFilePicker({label,file,onChange,uploaded=false,disabled=false,required=false}:{
 label:string;file:File|null;onChange:(file:File|null)=>void;uploaded?:boolean;disabled?:boolean;required?:boolean;
}){
 return (
         <span className={`relative flex min-h-12 items-center gap-3 rounded-xl border p-2 shadow-[inset_0_2px_5px_#0002] focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#0D3B34] ${file?"border-emerald-600 bg-emerald-50 text-emerald-900":"border-red-500 bg-red-50 text-red-800 hover:bg-red-100"}`}>
          <span className={`shrink-0 rounded-lg px-3 py-2 text-white ${file?"bg-emerald-800":"bg-red-700"}`}>
           {uploaded?"تم الرفع":file?"تغيير الملف":"اختيار ملف"}
          </span>
          <span aria-live="polite" className="min-w-0 break-all">{file?<>✓ <bdi>{file?.name}</bdi></>:"لم يتم اختيار ملف"}</span>
          <input aria-label={label} disabled={disabled||uploaded} required={required&&!uploaded} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="absolute inset-0 h-full w-full cursor-pointer opacity-0 file:cursor-pointer disabled:cursor-default" onChange={e=>onChange(e.target.files?.[0]||null)}/>
         </span>
 );
}
