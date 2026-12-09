const {Pool}=require('pg');
const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^\"|\"$/g,'').trim():'';};
const pool=new Pool({host:get('DB_HOST')||'localhost',port:+(get('DB_PORT')||5432),database:get('DB_NAME')||'Campus_connect_db',user:get('DB_USER')||'postgres',password:get('DB_PASSWORD')});
(async()=>{
 const q = async (sql,params=[])=> (await pool.query(sql,params)).rows;
 const acts = await q("select * from activities order by id desc limit 30");
 const enr = await q("select * from enrollments order by id desc limit 50");
 const orgs = await q("select * from organizations order by id");
 const ays = await q("select * from academic_years order by id desc limit 10");
 const subs = await q("select * from attendance_submissions order by id desc limit 30").catch(e=>[{err:e.message}]);
 const cats = await q("select * from activity_categories order by id").catch(e=>[{err:e.message}]);
 const notifs = await q("select id,user_id,type,title,is_read,created_at from notifications order by id desc limit 10").catch(e=>[{err:e.message}]);
 console.log(JSON.stringify({acts,enr,orgs,ays,subs,cats,notifs}));
 await pool.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
