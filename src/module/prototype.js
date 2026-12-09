import {periodKey,periodValue} from './method/config/period.js';
import {isObject,isNumber,isString,isArray,isDate} from './method/utils/type.js';

let taskQueue = [];

export default {
    _date:null,
    _walltime:false,
    parse:function(...argu){
        let params = argu.slice(0);
        // 墙钟输入(年月日分量/无时区字符串)才参与时区偏移修正;时间戳/Date/实例/带时区字符串为绝对时间
        this._walltime = false;
        if(params.length&&(params[0]||params[0]===0)){
            if(Object.getPrototypeOf(params[0])==Object.getPrototypeOf(this)){
                this._date = new Date(params[0].getTime());
                return this;
            }else if(isDate(params[0])){
                this._date = new Date(params[0].getTime());
            }else{
                let timezoneSuffix = null;
                // 参数映射
                if(isArray(params[0])){
                    params = periodValue.map((value,index)=>(params[0][index]!=null?params[0][index]:value));
                    this._walltime = true;
                }else if(isObject(params[0])){
                    params = periodValue.map((value,index)=>(params[0][periodKey[index]]!=null?params[0][periodKey[index]]:value));
                    this._walltime = true;
                }else if(params.length==1&&isString(params[0])){
                    const timeSuffixRegex = /(?:[\sT](?<hour>\d{1,2})?:(?<minute>\d{1,2})?(?::(?<second>\d{1,2}))?(?:\.(?<millsecond>\d{1,3}))?)?(?<timezone>Z|[+-]\d{2}:?\d{2})?/;
                    // YYYY-MM-DD 或 YYYY/MM/DD
                    const reg1 = new RegExp(`^(?<year>\\d{1,4})[-/](?<month>\\d{1,2})[-/](?<day>\\d{1,2})${timeSuffixRegex.source}`);
                    // MM-DD-YYYY 或 MM/DD/YYYY
                    const reg2 = new RegExp(`^(?<month>\\d{1,2})[-/](?<day>\\d{1,2})[-/](?<year>\\d{3,4})${timeSuffixRegex.source}`);
                    // YYYYMMDDHHmmssSSS
                    const reg3 = /^(?<year>[12]\d{3})(?<month>\d{2})(?<day>\d{2})(?<hour>\d{2})?(?<minute>\d{2})?(?<second>\d{2})?(?<millsecond>\d{1,3})?/;

                    let matchs1 = params[0].match(reg1);
                    let matchs2 = params[0].match(reg2);
                    let matchs3 = params[0].match(reg3);
                    let matchs = matchs1&&!matchs2?matchs1:(matchs2||matchs3);
                    if(matchs){
                        const groups = matchs.groups;
                        params = periodKey.map((key,index)=>+(groups[key]||periodValue[index]));
                        this._walltime = true;
                        if(groups.timezone){
                            timezoneSuffix = groups.timezone;
                            this._walltime = false;
                        }
                    }
                }else if(params.length>=2&&params.every(isNumber)){
                    this._walltime = true;
                }
                if(timezoneSuffix){
                    // 显式时区后缀: 按 UTC 校验字段后换算为绝对时间戳
                    const [year,month,day,hour,minute,second,millisecond] = params;
                    const utcTime = Date.UTC(year,month-1,day,hour,minute,second,millisecond);
                    const utc = new Date(utcTime);
                    if(year<100){
                        utc.setUTCFullYear(year);
                    }
                    const isInvalid = (
                        utc.getUTCFullYear()!==year||
                        utc.getUTCMonth()!==month-1||
                        utc.getUTCDate()!==day||
                        utc.getUTCHours()!==hour||
                        utc.getUTCMinutes()!==minute||
                        utc.getUTCSeconds()!==second||
                        utc.getUTCMilliseconds()!==millisecond
                    );
                    if(isInvalid){
                        this._date = new Date('');
                    }else{
                        let offset = 0;
                        if(timezoneSuffix!='Z'){
                            const match = timezoneSuffix.match(/([+-])(\d{2}):?(\d{2})/);
                            offset = (match[1]=='-'?-1:1)*(+match[2]*60 + +match[3]);
                        }
                        this._date = new Date(utcTime - offset*60000);
                        if(year<100){
                            this._date.setUTCFullYear(year);
                        }
                    }
                }else if(this._walltime){
                    // 参数修复
                    if(params.length>=2){
                        params[1]--;
                    }
                    // 字符串输入做字段范围校验（month 1-12, day 1-31, hour 0-23, minute/second 0-59）
                    const isInvalid = (function(){
                        if(params.length<3){
                            return false;
                        }
                        const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0, millisecond = 0] = params;
                        const date = new Date(year, month, day, hour, minute, second, millisecond);
                        if(year<100){
                            date.setFullYear(year);
                        }
                        return (
                            date.getFullYear() !== year ||
                            date.getMonth() !== month ||
                            date.getDate() !== day ||
                            date.getHours() !== hour ||
                            date.getMinutes() !== minute ||
                            date.getSeconds() !== second ||
                            date.getMilliseconds() !== millisecond
                        );
                    })();
                    if(isInvalid){
                        this._date = new Date(''); // 无效输入，置 Invalid Date
                    }else{
                        // 初始化
                        this._date = new Date(...params);
                        if(params.length>=2&&isNumber(params[0])&&params[0]<100){
                            this._date.setFullYear(params[0]);
                        }
                    }
                }else{
                    this._date = new Date(...params);
                }
            }
            if(this._walltime&&this._offset){
                this._date.setTime(this._date.getTime()-this._offset);
                delete this._walltime;    // 重解析路径就地消费(init 路径留给 timezone onInit)
            }
        }else{
            this._date = new Date();
        }
        return this;
    },
    init:function(...argu){
        this.parse(...argu);

        // 初始化
        let _ = this;
        taskQueue.forEach(function(task){
            task.bind(_)(...argu);
        });
        return this;
    },
    onInit(callback){
        taskQueue.push(callback);
    }
};