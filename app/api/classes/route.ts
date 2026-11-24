import {connectDB} from '@/lib/db';import Class from '@/models/Class';import {requireRole} from '@/lib/auth';import {fail,ok} from '@/lib/api';
export async function GET(){try{await requireRole(['admin','guru','kurikulum','kepsek','siswa']);}catch{return fail('Tidak diizinkan',403)}try{await connectDB();return ok(await Class.find().populate('homeroomTeacherId','name').populate('teacherIds','name').sort({name:1}).lean())}catch(e){console.error('Gagal ambil kelas:',e);return fail('Gagal mengambil data kelas',500)}}
export async function POST(req:Request){try{await requireRole(['admin']);await connectDB();const b=await req.json();if(!b.name)return fail('Nama kelas wajib diisi');return ok(await Class.create(b),201)}catch{return fail('Gagal membuat kelas',500)}}


