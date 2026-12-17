const fs = require('fs');
const path = require('path');

const appPath = path.join(process.cwd(), 'frontend', 'src', 'App.tsx');
let src = fs.readFileSync(appPath, 'utf8');

const editRouteLine = '<Route path="/owner/projects/:id/edit" element={<EditProjectPage />} />';

// Remove any misplaced occurrence inside another <Route ...> tag
src = src.replace(/\s*<Route path="\/owner\/projects\/:id\/edit" element=\{<EditProjectPage \/>\} \/>\s*/g, '\n');

// Insert cleanly right after the closing tag of the /owner/dashboard route
src = src.replace(
  /(path="\/owner\/dashboard"[\s\S]*?<\/Route>)/,
  `$1\n          ${editRouteLine}`
);

fs.writeFileSync(appPath, src, 'utf8');
console.log('Fixed App.tsx route placement around /owner/dashboard');
