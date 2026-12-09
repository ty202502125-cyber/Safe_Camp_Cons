const {Pool}=require('pg');
const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^\"|\"$/g,'').trim():'';};
const pool=new Pool({host:get('DB_HOST')||'localhost',port:+(get('DB_PORT')||5432),database:get('DB_NAME')||'Campus_connect_db',user:get('DB_USER')||'postgres',password:get('DB_PASSWORD')});
(async()=>{
 const q = async (sql)=> (await pool.query(sql)).rows;
 const acts = await q("select id,title,category,date,start_time,end_time,status,slots,college,created_by_id from activities order by id desc limit 20");
 const enr = await q("select id,user_id,act_id,status,attended,verified,hours,attendance_status,logged_at,verified_at from enrollments order by id desc limit 30");
 const orgs = await q("select * from organizations order by id");
 const ays = await q("select * from academic_years order by id desc limit 5");
 const subs = await q("select * from attendance_submissions order by id desc limit 20").catch(()=>[]);
 console.log(JSON.stringify({acts,enr,orgs,ays,subs}));
 await pool.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
