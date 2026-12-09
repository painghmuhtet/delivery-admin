import { Env } from '../types';
import { authenticate } from '../middleware/auth'; // Admin Auth ကို ဒီမှာ ချိတ်ရမယ်

export async function handleAdminRoutes(request: Request, env: Env, path: string): Promise<Response | null> {
    const method = request.method;

    // ၁။ Admin Dashboard အတွက် Delivery အားလုံး ဆွဲထုတ်ခြင်း
    if (path === '/api/admin/deliveries' && method === 'GET') {
        // လက်ရှိ Demo အတွက် Auth ကို ခဏ ကျော်ထားမယ် (နောက်မှ ပြင်မယ်)
        // const admin = await authenticateAdmin(request, env); 

        const { results } = await env.DB.prepare(`
            SELECT d.*, dr.first_name || ' ' || dr.last_name as driver_name 
            FROM deliveries d
            LEFT JOIN drivers dr ON d.driver_id = dr.id
            ORDER BY d.requested_at DESC
        `).all();

        return Response.json({ deliveries: results });
    }

    // ၂။ Driver တွေကို Assign လုပ်ခြင်း (PATCH /api/admin/deliveries/:id/assign)
    if (path.startsWith('/api/admin/deliveries/') && path.endsWith('/assign') && method === 'PATCH') {
        const deliveryId = path.split('/')[4];
        const body: any = await request.json();
        const driverId = body.driverId;

        await env.DB.prepare('UPDATE deliveries SET driver_id = ?, status = "ACCEPTED" WHERE id = ?')
            .bind(driverId, deliveryId).run();

        return Response.json({ message: 'Driver assigned' });
    }

    // ၃။ COD Reconcile (Admin က ငွေလက်ခံရယူပြီးကြောင်း အတည်ပြုခြင်း)
    if (path.startsWith('/api/admin/cod/') && path.endsWith('/remit') && method === 'PATCH') {
        const driverId = path.split('/')[4];
        
        await env.DB.prepare('UPDATE deliveries SET cod_remitted = 1 WHERE driver_id = ? AND cod_remitted = 0')
            .bind(driverId).run();
            
        return Response.json({ message: 'COD remitted successfully' });
    }

    return null;
}
