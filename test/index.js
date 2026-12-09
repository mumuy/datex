'use strict';
let test = require('tape');
let datex = require('..');

test('[Test]', function (t) {
    t.deepEqual(datex('2008-08-08').getTime(),1218124800000);
    t.deepEqual(datex('20080808').getTime(),1218124800000);
    t.deepEqual(datex(2022,10,1).format('YYYY年MM月DD日'),'2022年10月01日');
    t.deepEqual(datex(2022,10,1).set('year',2020).format(),'2020-10-01 00:00:00');
    t.deepEqual(datex(2022,10,1).change('year',1).format(),'2023-10-01 00:00:00');
    t.deepEqual(datex(2022,10,10).startOf('month').format(),'2022-10-01 00:00:00');
    t.deepEqual(datex(2022,10,10).endOf('month').format(),'2022-10-31 23:59:59');
    t.deepEqual(datex('2008-08-08 20:00').switchTimezone('America/New_York').change('hour',1).format(),'2008-08-08 09:00:00');
    t.deepEqual(datex('2008-08-08 20:00').change('hour',0.5).format('HH:mm'),'20:30');
    t.deepEqual(datex(2008,8,8,23,45,45).get('hour'),23);
    t.deepEqual(datex('1949-10-01').diffWith('2022-12-01','month'),-878);
    t.deepEqual(datex.duration({'day':1,'hour':2,'minute':3}).format('HH:mm:ss'),'26:03:00');
    t.deepEqual(datex().switchTimezone('Asia/Tokyo').parse('2026-01-01 00:00:00').switchTimezone('America/New_York').format(),'2025-12-31 10:00:00');
    t.end();
});

test('[Bugfix] 基础方法', function (t) {
    t.deepEqual(datex.unix(1672531199).getTime(),1672531199000);
    t.deepEqual(datex.unix(4102444800).getUnix(),4102444800);    // 2100年,验证32位溢出修复
    t.deepEqual(datex(2024,1,15).format('Q'),'1');
    t.deepEqual(datex(2024,3,15).format('Q'),'1');
    t.deepEqual(datex(2024,4,1).format('Q'),'2');
    t.deepEqual(datex(2024,12,15).format('Q'),'4');
    t.deepEqual(datex(2024,1,7).format('W'),'0');    // 周日
    t.deepEqual(datex(0).format('X'),'0');
    t.deepEqual(datex(2024,1,1).format('YYYYY'),'02024');
    t.deepEqual(datex('2024-01-01T00:00:00Z').getTime(),1704067200000);
    t.deepEqual(datex('2024-01-01T00:00:00+09:00').getTime(),1704034800000);
    t.deepEqual(datex('2024-01-01T00:00:00-05:00').getTime(),1704085200000);
    t.end();
});

test('[Bugfix] 引用隔离', function (t) {
    datex.switchTimezone('Asia/Tokyo');
    let a = datex('2024-01-01 00:00:00');
    let ts = a.getTime();
    let b = datex(a);
    t.deepEqual(a.getTime(),ts);    // 原实例不被污染
    t.deepEqual(b.getTime(),ts);    // 拷贝时间一致
    let jsDate = new Date(1704034800000);
    datex(jsDate);
    t.deepEqual(jsDate.getTime(),1704034800000);    // 原Date不被污染
    let c = a.clone();
    c.set('year',2030);
    t.deepEqual(a.get('year'),2024);    // clone 独立
    t.deepEqual(c.get('year'),2030);
    t.deepEqual(Object.prototype.hasOwnProperty.call(a,'_walltime'),false);    // 标记消费后即删
    t.deepEqual(Object.prototype.hasOwnProperty.call(c,'_walltime'),false);
    t.deepEqual(Object.prototype.hasOwnProperty.call(datex(),'_walltime'),false);
    a.parse('2024-06-01 12:00:00');    // 重解析仍正确换算
    t.deepEqual(a.format(),'2024-06-01 12:00:00');
    t.deepEqual(Object.prototype.hasOwnProperty.call(a,'_walltime'),false);
    datex.local();
    t.end();
});

test('[Bugfix] startOf/endOf week', function (t) {
    t.deepEqual(datex(2024,1,1).startOf('week').format(),'2023-12-31 00:00:00');
    t.deepEqual(datex(2024,1,3).startOf('week').format(),'2023-12-31 00:00:00');
    t.deepEqual(datex(2024,1,6).endOf('week').format(),'2024-01-06 23:59:59');
    t.end();
});

test('[Bugfix] 负向时长', function (t) {
    t.deepEqual(datex('2020-01-01').diffWith('2021-06-01').format(),'-0001-05-00 00:00:00');
    t.deepEqual(datex('2020-01-01').diffWith('2021-06-01','month'),-17);
    t.deepEqual(datex('2024-03-01 10:00:30').diffWith('2024-02-01 10:00:59','month'),0);    // 不足整月
    t.deepEqual(datex.duration(-90061000).format('DD HH:mm:ss'),'-01 01:01:01');
    t.deepEqual(datex.duration(1000).format('abc'),'abc');
    t.deepEqual(datex.duration('abc12:34').get(),0);
    let lang = datex.getLanguageCode();
    datex.switchLanguage('en-us');
    t.deepEqual(datex(Date.now()-3*86400000).fromNow(),'3 days ago');
    datex.switchLanguage(lang);
    t.end();
});

test('[Bugfix] 时区', function (t) {
    datex.switchTimezone('UTC');
    t.deepEqual(datex(1704067200000).format(),'2024-01-01 00:00:00');    // 时间戳输入为绝对时间
    t.deepEqual(datex(new Date(1704067200000)).format(),'2024-01-01 00:00:00');
    t.deepEqual(datex(0).format(),'1970-01-01 00:00:00');
    datex.switchTimezone('Asia/Tokyo');
    t.deepEqual(datex('2024-01-01T00:00:00+09:00[Asia/Tokyo]').getTime(),1704034800000);
    t.deepEqual(datex('2024-01-01T00:00:00+09:00[Asia/Tokyo]').format(),'2024-01-01 00:00:00');
    let d = datex('2024-01-01 00:00:00');
    d.set('year',2025);
    t.deepEqual(d.get('year'),2025);    // set 原地修改
    datex.local();
    t.end();
});

test('[Bugfix] 语言与边界', function (t) {
    let lang = datex.getLanguageCode();
    datex.switchLanguage('en-us');
    let d = datex(2024,1,1);
    d.switchLanguage('zh-cn');
    t.deepEqual(d.format('MMMM'),'一月');    // 实例语言生效
    t.deepEqual(datex(2024,1,1).format('MMMM'),'January');    // 全局不受实例影响
    datex.switchLanguage(lang);
    t.deepEqual(datex.min([]).isValid(),false);
    t.deepEqual(datex.max([]).isValid(),false);
    t.deepEqual(datex.min(['2024-01-01','2023-01-01']).format('YYYY-MM-DD'),'2023-01-01');
    t.end();
});

if(typeof Temporal !== 'undefined'){
    test('[Bugfix] Temporal', function (t) {
        let zdt = Temporal.ZonedDateTime.from('2024-01-01T00:00:00+09:00[Asia/Tokyo]');
        t.deepEqual(datex(zdt).getTime(),1704034800000);
        t.deepEqual(datex(zdt).format(),'2024-01-01 00:00:00');
        t.deepEqual(datex(zdt.toPlainDate()).format(),'2024-01-01 00:00:00');
        t.deepEqual(datex(Temporal.Instant.fromEpochMilliseconds(1704034800000)).getTime(),1704034800000);
        t.deepEqual(datex('2024-01-01T00:00:00+09:00[Foo/Bar]').getTime(),1704034800000);    // 非法时区不崩溃
        t.end();
    });
}

test('[Bugfix] 毫秒解析与补零', function (t) {
    t.deepEqual(datex('20240101123045123').get('millsecond'),123);    // 紧凑格式毫秒
    t.deepEqual(datex('2024-01-01 12:30:45.123').get('millsecond'),123);    // 字符串毫秒
    t.deepEqual(datex(2024,1,1,0,0,0,7).format('S|SS|SSS'),'0|00|007');
    t.deepEqual(datex(2024,1,1).format('SSS'),'000');
    t.end();
});

test('[Bugfix] 两位年份', function (t) {
    t.deepEqual(datex(99,1,1).isValid(),true);
    t.deepEqual(datex(99,1,1).get('year'),99);
    t.deepEqual(datex('0099-01-01').get('year'),99);
    t.deepEqual(datex('0099-01-01T00:00:00Z').get('year'),99);
    t.deepEqual(datex(99,1,1).format('YYY'),'099');
    t.end();
});

test('[Bugfix] 时区偏移显示', function (t) {
    t.deepEqual(datex.utc('2024-01-01').format('Z ZZ'),'+00:00 +0000');
    t.deepEqual(datex('2024-01-01T00:00:00+09:00').switchTimezone('Asia/Tokyo').format('Z'),'+09:00');
    t.deepEqual(datex.utc('2024-07-01').switchTimezone('America/New_York').format('ZZ'),'-0400');    // 夏令时
    t.deepEqual(datex.utc('2024-01-01').switchTimezone('Asia/Kathmandu').format('Z'),'+05:45');    // 非整小时时区
    t.end();
});

test('[Bugfix] zh-hk 语言包', function (t) {
    let lang = datex.getLanguageCode();
    datex.switchLanguage('zh-cn');
    t.deepEqual(datex.getLanguage().duration['now'],'现在');    // zh-cn 不再被 zh-hk 覆盖
    datex.switchLanguage('zh-hk');
    t.deepEqual(datex.getLanguage().duration['now'],'現在');
    t.deepEqual(datex(2024,1,1).format('MMMM'),'一月');
    datex.switchLanguage(lang);
    t.end();
});

test('[Coverage] 输入格式', function (t) {
    t.deepEqual(datex('2024-02-29').format('YYYY-MM-DD'),'2024-02-29');
    t.deepEqual(datex('2024/02/29').format('YYYY-MM-DD'),'2024-02-29');
    t.deepEqual(datex('02/29/2024').format('YYYY-MM-DD'),'2024-02-29');
    t.deepEqual(datex('02-29-2024').format('YYYY-MM-DD'),'2024-02-29');
    t.deepEqual(datex('20240229').format('YYYY-MM-DD'),'2024-02-29');
    t.deepEqual(datex('20240101123045').format(),'2024-01-01 12:30:45');
    t.deepEqual(datex('2024-01-01 12:30').format(),'2024-01-01 12:30:00');
    t.deepEqual(datex('2024-01-01T12:30:45').format(),'2024-01-01 12:30:45');
    t.deepEqual(datex([2024,1,2,3,4,5,6]).toArray(),[2024,1,2,3,4,5,6]);
    t.deepEqual(datex({year:2024,month:1,day:2,hour:3,minute:4,second:5,millsecond:6}).toArray(),[2024,1,2,3,4,5,6]);
    t.deepEqual(datex(2024,2).format(),'2024-02-01 00:00:00');
    t.deepEqual(datex(new Date(1704067200000)).getTime(),1704067200000);
    t.deepEqual(datex(datex('2024-01-01')).format(),'2024-01-01 00:00:00');
    t.deepEqual(datex(1704067200123).get('millsecond'),123);
    t.deepEqual(datex('2024-01-01T00:00:00+05:30').getTime(),1704047400000);
    t.deepEqual(datex('2024-01-01T00:00:00+0530').getTime(),1704047400000);
    t.deepEqual(datex('2024-01-01T00:00:00-05:00').getTime(),1704085200000);
    t.end();
});

test('[Coverage] 无效输入', function (t) {
    t.deepEqual(datex('2024-02-30').isValid(),false);
    t.deepEqual(datex('2024-13-01').isValid(),false);
    t.deepEqual(datex('2024-01-32').isValid(),false);
    t.deepEqual(datex('2024-01-01 25:00').isValid(),false);
    t.deepEqual(datex(2024,2,30).isValid(),false);
    t.deepEqual(datex('2023-02-29').isValid(),false);
    t.deepEqual(datex('hello').isValid(),false);
    t.deepEqual(datex('hello','YYYY-MM-DD').isValid(),false);
    t.deepEqual(datex().isValid(),true);
    t.end();
});

test('[Coverage] 取值与设置', function (t) {
    let d = datex(2024,1,2,3,4,5,6);
    t.deepEqual(d.get('year'),2024);
    t.deepEqual(d.get('month'),1);
    t.deepEqual(d.get('day'),2);
    t.deepEqual(d.get('hour'),3);
    t.deepEqual(d.get('minute'),4);
    t.deepEqual(d.get('second'),5);
    t.deepEqual(d.get('millsecond'),6);
    t.deepEqual(d.get('week'),2);    // 2024-01-02 周二
    t.deepEqual(d.get('timestamp'),d.getTime());
    t.deepEqual(datex(2024,1,1).set('month',12).set('day',31).format('YYYY-MM-DD'),'2024-12-31');
    t.deepEqual(datex('2024-01-03').set('week',0).format('YYYY-MM-DD'),'2023-12-31');
    t.deepEqual(datex('2024-01-01').set('timestamp',1704067200000).getTime(),1704067200000);
    t.deepEqual(datex('2024-01-01').change('day',-1).format('YYYY-MM-DD'),'2023-12-31');
    t.deepEqual(datex(2024,1,15).change('month',1).format('YYYY-MM-DD'),'2024-02-15');
    t.deepEqual(datex('2024-01-01T00:00:00Z').toISOString(),'2024-01-01T00:00:00.000Z');
    let obj = d.toObject();
    t.deepEqual(obj.week,2);
    t.deepEqual(obj.timestamp,d.getTime());
    t.ok('timezone' in obj);
    t.end();
});

test('[Coverage] 格式化', function (t) {
    let lang = datex.getLanguageCode();
    t.deepEqual(datex(2024,1,2,3,4,5).format(),'2024-01-02 03:04:05');
    t.deepEqual(datex(2024,1,2,3,4,5).format('YY/M/D H:m:s'),'24/1/2 3:4:5');
    t.deepEqual(datex(2024,1,1,0,30).format('hh:mm A'),'12:30 AM');
    t.deepEqual(datex(2024,1,1,13,0).format('hh:mm a'),'01:00 pm');
    t.deepEqual(datex('2024-01-01T00:00:00Z').format('X x'),'1704067200000 1704067200');
    t.deepEqual(datex(2024,1,1).format($=>$.year+'年'),'2024年');
    datex.switchLanguage('zh-cn');
    t.deepEqual(datex(2024,1,7).format('W WW WWW'),'0 周日 星期日');
    t.deepEqual(datex(2024,1,1).format('MMMM MMM Do'),'一月 1月 1日');
    datex.switchLanguage('en-us');
    t.deepEqual(datex(2024,1,7).format('WW WWW'),'Sun Sunday');
    t.deepEqual(datex(2024,10,1).format('MMMM MMM Do'),'October Oct 1st');
    datex.switchLanguage(lang);
    t.end();
});

test('[Coverage] startOf/endOf', function (t) {
    let d = datex(2024,3,15,12,30,45,123);
    t.deepEqual(d.startOf('year').format(),'2024-01-01 00:00:00');
    t.deepEqual(d.endOf('year').format(),'2024-12-31 23:59:59');
    t.deepEqual(d.startOf('month').format(),'2024-03-01 00:00:00');
    t.deepEqual(d.endOf('month').format(),'2024-03-31 23:59:59');
    t.deepEqual(d.startOf('day').format(),'2024-03-15 00:00:00');
    t.deepEqual(d.endOf('day').format(),'2024-03-15 23:59:59');
    t.deepEqual(d.startOf('hour').format(),'2024-03-15 12:00:00');
    t.deepEqual(d.endOf('hour').format(),'2024-03-15 12:59:59');
    t.deepEqual(d.startOf('minute').format(),'2024-03-15 12:30:00');
    t.deepEqual(d.endOf('minute').format(),'2024-03-15 12:30:59');
    t.deepEqual(d.startOf('second').format('HH:mm:ss'),'12:30:45');
    t.deepEqual(d.endOf('second').format('ss.SSS'),'45.999');
    t.deepEqual(d.startOf('timestamp').getTime(),d.getTime());
    t.deepEqual(datex(2024,2,10).endOf('month').format('YYYY-MM-DD'),'2024-02-29');
    t.end();
});

test('[Coverage] 对比方法', function (t) {
    t.deepEqual(datex('2024-01-02').isAfter('2024-01-01'),true);
    t.deepEqual(datex('2024-01-01').isBefore('2024-01-02'),true);
    t.deepEqual(datex('2024-01-01 10:00').isSame('2024-01-01 12:00','day'),true);
    t.deepEqual(datex('2024-01-01 10:00').isSame('2024-01-01 12:00'),false);
    t.deepEqual(datex('2024-02-01').isAfter('2024-01-31','month'),true);
    t.deepEqual(datex('2024-01-02').isBetween('2024-01-01','2024-01-03'),true);
    t.deepEqual(datex('2024-01-01').isBetween('2024-01-01','2024-01-03'),false);    // 开区间
    t.deepEqual(datex.min('2024-01-01','2023-06-01','2025-01-01').format('YYYY-MM-DD'),'2023-06-01');
    t.deepEqual(datex.max('2024-01-01','2023-06-01','2025-01-01').format('YYYY-MM-DD'),'2025-01-01');
    t.end();
});

test('[Coverage] 状态判定', function (t) {
    t.deepEqual(datex(2000,1,1).isLeapYear(),true);
    t.deepEqual(datex(1900,1,1).isLeapYear(),false);
    t.deepEqual(datex(2024,1,1).isLeapYear(),true);
    t.deepEqual(datex(2023,1,1).isLeapYear(),false);
    t.deepEqual(datex().isToday(),true);
    t.deepEqual(datex('2000-01-01').isToday(),false);
    t.deepEqual(datex('2024-01-06').isWeekend(),true);
    t.deepEqual(datex('2024-01-07').isWeekend(),true);
    t.deepEqual(datex('2024-01-08').isWeekend(),false);
    t.deepEqual(datex(2024,2,10).daysInMonth(),29);
    t.deepEqual(datex(2023,2,10).daysInMonth(),28);
    t.deepEqual(datex(2024,4,1).daysInMonth(),30);
    t.deepEqual(datex(2024,1,1).daysInYear(),366);
    t.deepEqual(datex(2023,1,1).daysInYear(),365);
    t.end();
});

test('[Coverage] 时长 duration', function (t) {
    t.deepEqual(datex.duration(1000).get(),1000);
    t.deepEqual(datex.duration(2,'hour').get('minute'),120);
    t.deepEqual(datex.duration({hour:2,minute:3}).get('minute'),123);
    t.deepEqual(datex.duration('12:34:56').get('second'),45296);
    t.deepEqual(datex.duration('-12:34:56').get(),-45296000);
    t.deepEqual(datex.duration('1:30').get('minute'),90);
    t.deepEqual(datex.duration('1000').get(),1000);
    t.deepEqual(datex.duration(datex('2024-01-02'),datex('2024-01-01')).get('day'),1);
    t.deepEqual(datex.duration(90061000).toObject(['hour','minute','second']),{value:90061000,hour:25,minute:1,second:1});
    t.deepEqual(datex.duration(90061000).format('HH:mm:ss'),'25:01:01');
    t.deepEqual(datex.duration(1000).change('second',1).get(),2000);
    t.deepEqual(datex('2020-01-01').diffWith('2024-01-01','year'),-4);    // this - that
    t.deepEqual(datex('2024-01-01').diffWith('hello'),0);
    t.deepEqual(datex('2024-01-02').diffWith('2024-01-01').get(),86400000);
    let lang = datex.getLanguageCode();
    datex.switchLanguage('en-us');
    t.deepEqual(datex(Date.now()+3*86400000+60000).fromNow(),'in 3 days');    // 预留缓冲避免毫秒截断
    datex.switchLanguage(lang);
    t.end();
});

test('[Coverage] 时区', function (t) {
    let localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    t.deepEqual(datex.utc('2024-01-01 00:00:00').getTime(),1704067200000);
    t.deepEqual(datex.utc(1704067200000).format(),'2024-01-01 00:00:00');
    t.deepEqual(datex.utc('2024-01-01').getTimezone(),'UTC');
    t.deepEqual(datex('2024-01-01').utc().getTimezone(),'UTC');
    t.deepEqual(datex.utc('2024-01-01').local().getTimezone(),localTz);
    t.deepEqual(datex.utc('2024-01-01 00:00:00').switchTimezone('Asia/Tokyo').format(),'2024-01-01 09:00:00');
    t.deepEqual(datex.utc('2024-07-01').switchTimezone('America/New_York').getTimezoneOffset(),240);
    t.deepEqual(datex.utc('2024-01-01').switchTimezone('America/New_York').getTimezoneOffset(),300);
    t.deepEqual(datex.utc('2024-07-01').switchTimezone('America/New_York').isDayLightSavingTime(),true);
    t.deepEqual(datex.utc('2024-01-01').switchTimezone('America/New_York').isDayLightSavingTime(),false);
    // change('day') 为固定 24h 毫秒语义,跨夏令时按经过时间计算
    t.deepEqual(datex.utc('2024-03-09 12:00').switchTimezone('America/New_York').change('day',1).format('YYYY-MM-DD HH:mm'),'2024-03-10 08:00');
    t.deepEqual(datex({year:2024,month:1,day:1,timezone:'UTC'}).getTime(),1704067200000);
    t.deepEqual(datex.isSupportedTimezone('Asia/Shanghai'),true);
    t.deepEqual(datex.isSupportedTimezone('Asia/Katmandu'),true);    // 旧标准映射
    t.deepEqual(datex.isSupportedTimezone('Foo/Bar'),false);
    t.deepEqual(datex.getSupportedTimezones().includes('Asia/Shanghai'),true);
    t.deepEqual(datex.getSupportedTimezones(true).includes('Asia/Kolkata'),true);
    t.deepEqual(datex.getSupportedTimezones(true).includes('Asia/Calcutta'),false);
    t.end();
});

test('[Coverage] 语言', function (t) {
    let lang = datex.getLanguageCode();
    datex.switchLanguage('zh-cn');
    let d = datex();
    d.setLanguage('zh-cn',{duration:{now:'此刻'}});
    t.deepEqual(d.getLanguage().duration['now'],'此刻');    // 实例自定义生效
    t.deepEqual(datex.getLanguage().duration['now'],'现在');    // 全局不受实例影响
    t.deepEqual(datex.getLanguageCode(),'zh-cn');
    datex.switchLanguage(lang);
    t.end();
});

test('[Coverage] 自定义格式解析', function (t) {
    let lang = datex.getLanguageCode();
    datex.switchLanguage('en-us');
    t.deepEqual(datex('Oct 1st, 2024','MMM Do, YYYY').format(),'2024-10-01 00:00:00');
    t.deepEqual(datex('January 15, 2024','MMMM DD, YYYY').format(),'2024-01-15 00:00:00');    // 单位 token 按长度匹配,两位日用 DD
    datex.switchLanguage(lang);
    t.deepEqual(datex('1704067200000','X').getTime(),1704067200000);
    t.deepEqual(datex('1704067200','x').getTime(),1704067200000);
    t.deepEqual(datex('2024-01-01 12:30 AM','YYYY-MM-DD hh:mm A').get('hour'),0);
    t.deepEqual(datex('2024-01-01 12:30 PM','YYYY-MM-DD hh:mm A').get('hour'),12);
    t.deepEqual(datex('2024/01/01 08:30','YYYY/MM/DD HH:mm').format(),'2024-01-01 08:30:00');
    t.end();
});

test('[Coverage] getList', function (t) {
    let list = datex('2024-01-01').getList(86400000,3);
    t.deepEqual(list.length,3);
    t.deepEqual(list.map(d=>d.format('YYYY-MM-DD')),['2024-01-01','2024-01-02','2024-01-03']);
    t.end();
});

test('[Coverage] countdown', async function (t) {
    let calls = 0;
    await datex.duration(120).countdown(function(){calls++;},30);
    t.ok(calls>0,'duration 倒计时回调触发');
    await datex(Date.now()-1000).countdown(function(){},30);    // 过期目标立即结束
    t.ok(true,'过期目标正常 resolve');
    let calls2 = 0;
    await datex(Date.now()+120).countdown(function(){calls2++;},30);
    t.ok(calls2>0,'实例倒计时回调触发');
    t.end();
});

if(typeof Temporal !== 'undefined'){
    test('[Coverage] Temporal 输入输出', function (t) {
        t.deepEqual(datex(Temporal.PlainDateTime.from('2024-01-01T12:30:45')).format(),'2024-01-01 12:30:45');
        t.deepEqual(datex(Temporal.PlainMonthDay.from('03-15')).format('MM-DD'),'03-15');
        t.deepEqual(datex(Temporal.PlainTime.from('12:34:56')).format('HH:mm:ss'),'12:34:56');
        t.deepEqual(datex(Temporal.PlainYearMonth.from('2024-03')).format('YYYY-MM-DD'),'2024-03-01');
        let d = datex.utc('2024-01-01');
        t.deepEqual(d.toInstant().epochMilliseconds,1704067200000);
        t.deepEqual(String(d.toZonedDateTime()),'2024-01-01T00:00:00+00:00[UTC]');
        t.deepEqual(String(d.toPlainDateTime()),'2024-01-01T00:00:00');
        t.deepEqual(String(d.toPlainDate()),'2024-01-01');
        t.deepEqual(String(d.toPlainYearMonth()),'2024-01');
        t.deepEqual(String(d.toPlainMonthDay()),'01-01');
        t.deepEqual(String(d.toPlainTime()),'00:00:00');
        t.end();
    });
}else{
    test('[Coverage] Temporal 不可用降级', function (t) {
        t.deepEqual(datex().toInstant(),null);
        t.deepEqual(datex().toZonedDateTime(),null);
        t.deepEqual(datex().toPlainDate(),null);
        t.end();
    });
}