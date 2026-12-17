const fs = require('fs'); 
const path = require('path'); 
const file = path.join('Adesh_Enterprises', 'frontend', 'src', 'components', 'admin', 'ManageProjectsSection.tsx'); 
let s = fs.readFileSync(file, 'utf8'); 
const amp = String.fromCharCode(38), lt = String.fromCharCode(60), gt = String.fromCharCode(62), q = String.fromCharCode(39); 
const b1 = lt + 'button type="button" onClick={() = window.history.pushState({}, "", "/owner/projects/" + p.id + "/edit"); window.dispatchEvent(new PopStateEvent("popstate")); }} className="mr-2 mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#14283F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e3a5c]"' + gt + lt + 'Pencil className="h-3.5 w-3.5" /' + gt + ' Edit ' + amp + ' Add Photos' + lt + '/button' + gt; 
const b2 = lt + 'button type="button" onClick={() = className="mr-2 mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#14283F] ring-1 ring-amber-300 hover:bg-amber-400"' + gt + lt + 'Camera className="h-3.5 w-3.5" /' + gt + ' Edit Photos' + lt + '/button' + gt; 
const b3 = lt + 'button type="button" onClick={() = className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-600 hover:text-white"' + gt + lt + 'Trash2 className="h-3.5 w-3.5" /' + gt + ' Remove Project' + lt + '/button' + gt; 
fs.writeFileSync(file, s, 'utf8'); console.log('Fixed ManageProjectsSection.tsx cleanly'); 
