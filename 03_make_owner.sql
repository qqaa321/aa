-- ============================================================
-- Time Traveler — 把指定帳號設為店長
-- 請把下面 email 改成你的帳號，再執行
-- ============================================================

-- 先更新設定表的 owner
update public.app_settings
set owner_user_id = (select id from auth.users where email = 'YOUR_EMAIL_HERE')
where id = 1;

-- 再更新 profiles
update public.profiles
set is_owner = false;

update public.profiles
set is_owner = true
where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');

-- 驗證
select u.id, u.email, u.confirmed_at, p.is_owner
from auth.users u
left join public.profiles p on p.id = u.id
order by p.is_owner desc, u.created_at desc;
