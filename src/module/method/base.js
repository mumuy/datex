/*
 * 基础方法
*/
import {periodKey,periodMap} from './config/period.js';
import {isString,isFunction,isNumber} from './utils/type.js';
import structuredClone from './runtime/structuredClone.js';

export default function(datex,proto){
    Object.assign(datex,{
        unix(timestamp){
            return datex(Math.floor(timestamp*1000));
        }
    });

    Object.assign(proto,{
        toDate(){
            return this._date;
        },
        toObject(){
            let D = this._date;
            return {
                'year':D.getFullYear(),
                'month':D.getMonth()+1,
                'day':D.getDate(),
                'hour':D.getHours(),
                'minute':D.getMinutes(),
                'second':D.getSeconds(),
                'millsecond':D.getMilliseconds(),
                'timestamp':D.getTime(),
                'week':D.getDay()
            };
        },
        toArray(){
            let $ = this.toObject();
            return periodKey.map(name=>$[name]);
        },
        toString(){
            return this._date.toString();
        },
        toISOString(){
            return this._date.toISOString();
        },
        getTime(){
            return this._date.getTime();
        },
        getUnix(){
            return Math.floor(this._date.getTime()/1000);
        },
        clone(){
            let clone = Object.create(Object.getPrototypeOf(this));
            return Object.assign(clone, structuredClone(this));
        },
        isValid(){
            return isNumber(this.getTime());
        },
        set(unit,value){
            let D = this._date;
            let $ = this.toObject();
            switch (unit) {
                case 'year':
                    D.setFullYear(value);
                    break;
                case 'month':
                    D.setMonth(value-1);
                    break;
                case 'day':
                    D.setDate(value);
                    break;
                case 'hour':
                    D.setHours(value);
                    break;
                case 'minute':
                    D.setMinutes(value);
                    break;
                case 'second':
                    D.setSeconds(value);
                    break;
                case 'millsecond':
                    D.setMilliseconds(value);
                    break;
                case 'timestamp':
                    D.setTime(value);
                    break;
                case 'week':
                    D.setDate($.day-$.week+value);
                    break;
            }
            return this;
        },
        change(unit,value){
            let $ = this.toObject();
            if(['day','hour','minute','second','millsecond'].includes(unit)){
                return this.set('timestamp',$['timestamp']+value*periodMap[unit]);
            }else{
                return this.set(unit,$[unit]+value);
            }
        },
        get(unit){
            let $ = this.toObject();
            return $[unit];
        },
        format(pattern = 'YYYY-MM-DD HH:mm:ss'){
            if(isString(pattern)){
                let D = this._date;
                let $ = this.toObject();
                // 目标时区偏移(分钟,西正东负),由实例偏移量换算而非本地时区
                let offsetMin = D.getTimezoneOffset() - this._offset/60000;
                let offsetSign = offsetMin>0?'-':'+';
                let offsetHH = (''+(~~(Math.abs(offsetMin)/60))).padStart(2,'0');
                let offsetMM = (''+(Math.abs(offsetMin)%60)).padStart(2,'0');
                let map = {
                    'Y':''+$.year,
                    'YYYY':(''+$.year).padStart(4,'0'),
                    'YY':(''+($.year%100)).padStart(2,'0'),
                    'M':''+$.month,
                    'D':''+$.day,
                    'H':''+$.hour,
                    'h':''+($.hour%12||12),
                    'm':''+$.minute,
                    's':''+$.second,
                    'S':''+(~~($.millsecond/100)),
                    'SS':(''+(~~($.millsecond/10))).padStart(2,'0'),
                    'SSS':(''+$.millsecond).padStart(3,'0'),
                    'Z':offsetSign+offsetHH+':'+offsetMM,
                    'ZZ':offsetSign+offsetHH+offsetMM,
                    'A':['AM','PM'][~~($.hour/12)],
                    'a':['am','pm'][~~($.hour/12)],
                    'X':$.timestamp,
                    'x':Math.floor($.timestamp/1000),
                    'Q':''+(~~(($.month-1)/3)+1),
                    'W':$.week
                };
                return pattern.replace(/Y+|M+|Do|D+|H+|h+|m+|s+|S+|Z+|A|a|X|x|Q|W+/g,function(key){
                    if(map[key]!=null){
                        return ''+map[key];
                    }
                    if(map[key[0]]!=null){
                        return (''+map[key[0]]).padStart(key.length,'0');
                    }
                    return key;
                });
            }else if(isFunction(pattern)){
                return pattern(this.toObject())||'';
            }
        }
    });
};
