const fs = require("fs");
const path = require("path");
const dir = path.join("Adesh_Enterprises","frontend","src","components","admin");
const file = path.join(dir,"ManageProjectsSection.tsx");
const baks = fs.readdirSync(dir).filter(function(f){return f.indexOf("ManageProjectsSection.tsx.")===0 && f.indexOf(".bak")!==-1;}).sort();
if (baks.length) { fs.copyFileSync(path.join(dir, baks[baks.length - 1]), file); console.log("Restored:", baks[baks.length - 1]); }
let s = fs.readFileSync(file, "utf8");
if (s.indexOf("setPhotoModalProject") === -1) {
  s = s.replace("const navigate = useNavigate();", "const navigate = useNavigate();\n  const [photoModalProject, setPhotoModalProject] = useState(null);\n  const [deletingPhotoUrl, setDeletingPhotoUrl] = useState("''");");
}
const editAddBtn = "<button type="button" onClick={function(){navigate("'/owner/projects/' + p.id + "'/edit'");}} className="inline-flex items-center gap-1.5 rounded-lg bg-[#14283F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e3a5c]"><Pencil className="h-3.5 w-3.5" /> Edit "&" Add Photos</button>";
const editPhotosBtn = "<button type="button" onClick={function(){setPhotoModalProject(p);}} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#14283F] ring-1 ring-amber-300 hover:bg-amber-400"><Camera className="h-3.5 w-3.5" /> Edit Photos</button>";
if (s.indexOf("Edit "&" Add Photos") === -1) {
  s = s.replace(/<button[^>]*onClick={[^}]*handleDelete(p.id)[^}]*}[^>]*>[\s\S]*?<\/button>/, editAddBtn + " " + editPhotosBtn + " $&");
}
const modal = [
  "",
  "{photoModalProject && (",
  "  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">",
  "    <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">",
  "      <div className="flex items-center justify-between border-b border-slate-200 pb-3">",
  "        <h3 className="text-lg font-bold text-[#14283F]">Edit Photos - {photoModalProject.project_name}</h3>",
  "        <button type="button" onClick={function(){setPhotoModalProject(null);}} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>",
  "      </div>",
  "      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">",
  "        {Array.from(new Map([photoModalProject.cover_image_url?[photoModalProject.cover_image_url,{url:photoModalProject.cover_image_url,label:"'Cover Photo'"}]:null,photoModalProject.before_image_url?[photoModalProject.before_image_url,{url:photoModalProject.before_image_url,label:"'Before Photo'"}]:null,photoModalProject.after_image_url?[photoModalProject.after_image_url,{url:photoModalProject.after_image_url,label:"'After Photo'"}]:null,photoModalProject.gallery&&photoModalProject.gallery.beforePhoto&&photoModalProject.gallery.beforePhoto.url?[photoModalProject.gallery.beforePhoto.url,{url:photoModalProject.gallery.beforePhoto.url,label:"'Before Photo'"}]:null,photoModalProject.gallery&&photoModalProject.gallery.afterPhoto&&photoModalProject.gallery.afterPhoto.url?[photoModalProject.gallery.afterPhoto.url,{url:photoModalProject.gallery.afterPhoto.url,label:"'After Photo'"}]:null].concat(((photoModalProject.gallery&&photoModalProject.gallery.photos)||[]).filter(function(item){return item&&item.url;}).map(function(item,i){return [item.url,{url:item.url,label:item.caption||item.stage||("'Photo '+(i+1))}];}))).filter(Boolean)).map(function(entry){const ph = entry[1]; return ("<div key={ph.url} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"><img src={ph.url} alt={ph.label} className="h-40 w-full object-cover" /><div className="flex items-center justify-between gap-2 p-3"><span className="truncate text-xs font-semibold text-slate-700">{ph.label}</span><button type="button" disabled={deletingPhotoUrl===ph.url} onClick={async function(){setDeletingPhotoUrl(ph.url);try{await api.delete("'/admin/projects/'+photoModalProject.id+"'/photos'",{data:{url:ph.url}});if(typeof fetchProjects==="'function'")await fetchProjects();setPhotoModalProject(function(prev){if(!prev)return null;const ng=prev.gallery?Object.assign({},prev.gallery,{photos:(prev.gallery.photos||[]).filter(function(x){return x.url!==ph.url;}),beforePhoto:prev.gallery.beforePhoto&&prev.gallery.beforePhoto.url===ph.url?{url:"''",publicId:"''"}:prev.gallery.beforePhoto,afterPhoto:prev.gallery.afterPhoto&&prev.gallery.afterPhoto.url===ph.url?{url:"''",publicId:"''"}:prev.gallery.afterPhoto}):null;return Object.assign({},prev,{cover_image_url:prev.cover_image_url===ph.url?"''":prev.cover_image_url,before_image_url:prev.before_image_url===ph.url?"''":prev.before_image_url,after_image_url:prev.after_image_url===ph.url?"''":prev.after_image_url,gallery:ng});});}finally{setDeletingPhotoUrl("''");}}} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50">{deletingPhotoUrl===ph.url?"'Deleting...'":"'Delete'"}</button></div></div>);})}
  "      </div>",
  "    </div>",
  "  </div>",
  ")}",
  ""];
const lastDiv = s.lastIndexOf("</div>");
if (lastDiv !== -1 && s.indexOf("Edit Photos - {photoModalProject.project_name}") === -1) {
  s = s.slice(0, lastDiv) + modal.join("\n") + s.slice(lastDiv);
}
fs.writeFileSync(file, s, "utf8");
console.log("Done: Edit "&" Add Photos + Edit Photos added");