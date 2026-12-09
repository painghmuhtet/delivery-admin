// src/index.ts ထဲမှာ ဒါလေး ထည့်ပါ
import { handleAdminRoutes } from './routes/admin'; // အသစ်ဆောက်ရမယ်

// ... (fetch function ထဲမှာ)
if (path.startsWith('/api/admin')) {
    response = await handleAdminRoutes(request, env, path);
}
