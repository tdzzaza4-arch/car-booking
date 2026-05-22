const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// เชื่อมต่อกับ Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// ====================================================
// 1. API: ดึงรายชื่อรถยนต์ทั้งหมดที่พร้อมใช้งาน
// ====================================================
app.get('/api/vehicles', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('vehicles')
            .select('*')
            .eq('status', 'available');

        if (error) throw error;
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ====================================================
// 2. API: ส่งข้อมูลการจองรถใหม่เข้าสู่ระบบ
// ====================================================
app.post('/api/bookings', async (req, res) => {
    const { user_id, vehicle_id, purpose, destination, passenger_count, start_date, end_date } = req.body;

    console.log("\n=========================================");
    console.log("🚗 มีการกดจองรถเข้ามาในระบบ!");
    console.log("-> ค่า vehicle_id ที่ได้รับคือ:", vehicle_id);
    console.log("-> ข้อมูล req.body ทั้งหมด:", req.body);
    console.log("=========================================\n");

    try {
        const { data, error } = await supabase
            .from('bookings')
            .insert([
                {
                    user_id,
                    vehicle_id,
                    purpose,
                    destination,
                    passenger_count,
                    start_date,
                    end_date,
                    status: 'pending' // เริ่มต้นเป็น "รออนุมัติ"
                }
            ])
            .select();

        if (error) throw error;

        // อัปเดตสถานะรถคันที่ถูกจองให้เป็น 'unavailable'
        const { error: vehicleError } = await supabase
            .from('vehicles')
            .update({ status: 'unavailable' })
            .eq('id', vehicle_id);

        if (vehicleError) {
            console.log("❌ อัปเดตสถานะรถล้มเหลวเพราะ:", vehicleError.message);
            throw vehicleError;
        } else {
            console.log("✅ อัปเดตสถานะรถในตาราง vehicles สำเร็จเรียบร้อย!");
        }

        res.status(201).json({ message: 'ส่งคำขอจองรถสำเร็จแล้ว', data });
    } catch (error) {
        console.log("❌ เกิดข้อผิดพลาดในระบบ:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// ====================================================
// 3. API: ดึงรายการจองทั้งหมดในระบบ (มีชุดเดียวพอ)
// ====================================================
app.get('/api/bookings', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('bookings')
            .select('*')
            .order('created_at', { ascending: false }); // เรียงจากใบจองล่าสุดขึ้นก่อน

        if (error) throw error;
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ====================================================
// 4. API: อัปเดตสถานะการจอง (Approved / Rejected)
// ====================================================
app.patch('/api/bookings/:id', async (req, res) => {
    const { id } = req.params;
    const { status, vehicle_id } = req.body;

    try {
        const { data, error } = await supabase
            .from('bookings')
            .update({ status })
            .eq('id', id)
            .select();

        if (error) throw error;

        // ถ้าอนุมัติผ่าน หรือกรณีที่แอดมินกดปฏิเสธ (rejected) ให้คืนค่ารถกลับมาเป็นว่าง
// ถ้าสถานะเป็นปฏิเสธ (rejected) หรือ คืนรถเสร็จสิ้น (completed) ให้ปรับรถกลับมา "พร้อมใช้งาน (available)"
        if (status === 'rejected' || status === 'completed') {
            const { error: vehicleError } = await supabase
                .from('vehicles')
                .update({ status: 'available' })
                .eq('id', vehicle_id);

            if (vehicleError) throw vehicleError;
        }

        res.status(200).json({ message: 'อัปเดตสถานะคำขอเรียบร้อยแล้ว', data });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ====================================================
// เปิด Server ที่ Port 3000 (อยู่ล่างสุดเสมอ)
// ====================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});