/*
 * 时长间隔相关方法
*/ 
import {periodKey,periodMap,sign2key} from './config/period.js';
import {isObject,isNumber,isString,isFunction} from './utils/type.js';

class duration{
    #source = null;
    #target = null;
    constructor(...param){
        let _ = this;
        _.value = 0;
        if(param.length==2){
            if(isObject(param[0])&&isObject(param[1])){
                _.#source = param[0];
                _.#target = param[1];
                _.value = _.#source.getTime() - _.#target.getTime();
            }else if(isNumber(param[0])&&isString(param[1])){
                _.change(param[1],param[0]);
            }
        }else if(param.length==1){
            if(isObject(param[0])){
                for(let unit in param[0]){
                    _.change(unit,param[0][unit]);
                }
            }else if(isNumber(param[0])){
                _.value += param[0];
            }else if(isString(param[0])){
                const match = param[0].match(/^([+-])?(\d{1,2}):(\d{1,2}):?(\d{1,2})?$/);
                if(match){
                    const [all,sign='+',hour=0,minute=0,second=0] = match;
                    const item = {hour,minute,second};
                    for(let unit in item){
                        if(sign=='-'){
                            _.value -= periodMap[unit]*item[unit];
                        }else{
                            _.value += periodMap[unit]*item[unit];
                        }
                    }
                }else{
                    const n = Number(param[0]);              // 无冒号的纯数字字符串按毫秒兜底
                    if(!isNaN(n)){
                        _.value += n;
                    }
                }
            }
        }
    }
    #getResultByKeys(keys){
        let _ = this;
        let $ = {};
        if(_.#source&&_.#target){
            let timevalue = _.value;
            let source = _.#source.clone();
            let target = _.#target.clone();
            keys.forEach(function(unit){
                const value = _.value;
                $[unit] = _.get(unit);
                _.change(unit,-$[unit]);
                if(timevalue<0?_.value>0:_.value<0){ // 越过零点说明不够减,恢复
                    $[unit] = 0;
                    _.value = value;
                    _.#source = source;
                    _.#target = target;
                }
            });
            _.value = timevalue;
            _.#source = source;
            _.#target = target;
        }else{
            let timevalue = _.value;
            keys.forEach(function(unit){
                if(periodMap[unit]){
                    $[unit] = Math.trunc(timevalue/periodMap[unit])||0;
                    timevalue = timevalue%periodMap[unit];
                }
            });
        }
        return $;
    }
    change(unit,value){
        let _ = this;
        if(_.#source&&_.#target){
            let source = _.#source.clone();
            let target = _.#target.clone();
            source = source.change(unit,value);
            _.value = source.getTime() - target.getTime();
            _.#source = source;
            _.#target = target;
        }else if(periodMap[unit]){
            _.value += periodMap[unit]*value;
        }
        return _;
    }
    get(unit){
        let _ = this;
        if(unit){
            if(_.#source&&_.#target){
                let source = _.#source;
                let target = _.#target;
                let timeValue = _.value;
                let value = 0;
                if(unit=='month'){
                    let s = source.toObject();
                    let t = target.toObject();
                    value = (12*(s.year-1)+s.month) - (12*(t.year-1)+t.month);
                    // 日及以内时间按字典序比较,不足整月的部分向零修正
                    let sRest = s.day*8.64e7+s.hour*3.6e6+s.minute*6e4+s.second*1e3+s.millsecond;
                    let tRest = t.day*8.64e7+t.hour*3.6e6+t.minute*6e4+t.second*1e3+t.millsecond;
                    if(value<0&&sRest>tRest){
                        value+=1;
                    }else if(value>0&&sRest<tRest){
                        value-=1;
                    }
                }else if(unit=='year'){
                    let s = source.toObject();
                    let t = target.toObject();
                    value = s.year - t.year;
                    let sRest = s.month*32*8.64e7+s.day*8.64e7+s.hour*3.6e6+s.minute*6e4+s.second*1e3+s.millsecond;
                    let tRest = t.month*32*8.64e7+t.day*8.64e7+t.hour*3.6e6+t.minute*6e4+t.second*1e3+t.millsecond;
                    if(value<0&&sRest>tRest){
                        value+=1;
                    }else if(value>0&&sRest<tRest){
                        value-=1;
                    }
                }else if(periodMap[unit]){
                    value = Math.trunc(timeValue/periodMap[unit]);
                }
                return value;
            }else if(periodMap[unit]){
                return Math.trunc(_.value/periodMap[unit])||0;
            }else {
                return 0;
            }
        }else{
            return _.value;
        }
    }
    toObject(keys = periodKey){
        let _ = this;
        return Object.assign({
            value:_.value
        },_.#getResultByKeys(keys));
    }
    format(pattern = 'YYYY-MM-DD HH:mm:ss'){
        let _ = this
        if(isString(pattern)){
            let keys = [];
            (pattern.match(/Y+|M+|D+|H+|m+|s+|S+/g)||[]).forEach(function(sign){
                let key = sign2key[sign[0]];
                if(!keys.includes(key)){
                    keys.push(key);
                }
            });
            let $ = _.#getResultByKeys(keys);
            let isNegative = keys.some(u=>$[u]<0);
            let map = {
                'Y':''+Math.abs($.year),
                'M':''+Math.abs($.month),
                'D':''+Math.abs($.day),
                'H':''+Math.abs($.hour),
                'm':''+Math.abs($.minute),
                's':''+Math.abs($.second),
                'S':''+Math.abs($.millsecond),
            };
            let str = pattern.replace(/Y+|M+|D+|H+|m+|s+|S+/g,function(key){
                if(map[key]!==undefined){
                    return map[key].padStart(key.length,'0');
                }else if(map[key[0]]!==undefined){
                    return map[key[0]].padStart(key.length,'0');
                }
                return '';
            });
            return (isNegative?'-':'')+str;
        }else if(isFunction(pattern)){
            return pattern(this.toObject()).toString()||'';
        }
    }
    countdown(callback = function(){},interval=1000){
        interval = interval>0?interval:1000;
        let time = this.toObject().value;
        let lasttime = Date.now();
        const tick = typeof requestAnimationFrame!=='undefined' ? requestAnimationFrame: (fn)=>setTimeout(fn, interval);
        return new Promise((resolve, reject) => {
            const doTask = () => {
                const timestamp = +(Math.floor(Date.now()/interval) * interval).toFixed(0);
                if(lasttime !== timestamp){
                    lasttime = timestamp;
                    time -= interval;
                    if(time>0){
                        callback();
                    }else{
                        resolve();
                        return;
                    }
                }
                tick(doTask);
            }
            doTask();
        });
    }
}

export default function(datex,proto){
    Object.assign(datex,{
        duration(...param){
            return new duration(...param);
        }
    });

    Object.assign(proto,{
        diffWith(that,unit){
            that = datex(that);
            if(!that.isValid()){
                return 0;
            }
            let duration = datex.duration(this,that);
            if(unit){
                return duration.get(unit);
            }else{
                return duration;
            }
        },
        fromNow(){
            let now = datex();
            let duration = datex.duration(this,now);
            let $ = duration.toObject();
            let isPast = $.value<0;
            let result = '';
            let languageMap= this.getLanguage()||datex.getLanguage();
            const lang = this.getLanguageCode();
            const rtf = new Intl.RelativeTimeFormat(lang,{ numeric:'auto'});    // 输出可能使用更符合习惯的措辞，例如使用 "昨天" 而不是 "1天前"
            ['year','month','day','hour','minute','second'].forEach(function(unit){
                let value = $[unit];
                if(!result&&value){
                    result = rtf.format(value, unit);
                }
            });
            if(!result){
                if($.value){
                    result = (isPast?languageMap['duration']['past moments']:languageMap['duration']['future moments']);
                }else{
                    result = languageMap['duration']['now'];
                } 
            }
            return result;
        },
        countdown(callback = function(){},interval=1000){
            interval = interval>0?interval:1000;
            const period = new duration(interval).toObject().value;
            const target = this.getTime();
            let lasttime = Date.now();
            const tick = typeof requestAnimationFrame!=='undefined' ? requestAnimationFrame: (fn)=>setTimeout(fn, interval);
            return new Promise((resolve, reject) => {
                const doTask = () => {
                    const timestamp = +(Math.floor(Date.now()/period) * period).toFixed(0);
                    if(lasttime !== timestamp){
                        lasttime = timestamp;
                        if(target-timestamp>0){
                            callback();
                        }else{              
                            resolve();
                            return;
                        }
                    }
                    tick(doTask);
                };
                doTask();
            });
        },
        getList(interval=1000,count){
            const period = new duration(interval).toObject().value;
            let time = 0;
            const result = [];
            for(let i=0;i<count;i++){
                result.push(this.clone().change('millsecond',time));
                time += period;
            }
            return result;
        }
    });
};
