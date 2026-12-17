const fs=require("fs");
const target="Adesh_Enterprises\\frontend\\src\\components\\admin\\ManageProjectsSection.tsx";
const lt=String.fromCharCode(60),gt=String.fromCharCode(62),amp=String.fromCharCode(38);
const mk=function(fn,cls,ic,txt){return lt+"button type="button" onClick="+fn+" className=""+cls+"""+gt+lt+ic+" /"+gt+" "+txt+lt+"/button"+gt;};
const b1=mk("{function(){window.history.pushState({},"","/owner/projects/"+p.id+"/edit");window.dispatchEvent(new PopStateEvent("popstate"));}}","rounded-lg bg-[#14283F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e3a5c]","Pencil className="h-3.5 w-3.5"","Edit "+amp+" Add Photos");
const b2=mk("{function(){setPhotoModalProject(p);}}","rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#14283F] ring-1 ring-amber-300 hover:bg-amber-400","Camera className="h-3.5 w-3.5"","Edit Photos");
const b3=mk("{function(){handleDelete(p.id);}}","rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-600 hover:text-white","Trash2 className="h-3.5 w-3.5"","Remove Project");