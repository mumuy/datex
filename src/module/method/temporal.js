/*
 * Temporal解析支持
*/
import {isString} from './utils/type.js';

const isSupportTemporal = typeof Temporal !== 'undefined';


function isInstant(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.Instant;
}

function isZonedDateTime(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.ZonedDateTime;
}

function isPlainDateTime(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.PlainDateTime;
}

function isPlainDate(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.PlainDate;
}

function isPlainTime(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.PlainTime;
}

function isPlainYearMonth(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.PlainYearMonth;
}

function isPlainMonthDay(value){
    return typeof Temporal !== 'undefined' && value instanceof Temporal.PlainMonthDay;
}


export default function(datex,proto){

    Object.assign(proto,{
        toInstant(){
            return isSupportTemporal?Temporal.Instant.fromEpochMilliseconds(this.getTime()):null;
        },
        toZonedDateTime(){
            return isSupportTemporal?Temporal.Instant.fromEpochMilliseconds(this.getTime()).toZonedDateTimeISO(this._timezone):null;
        },
        toPlainDateTime(){
            return isSupportTemporal?this.toZonedDateTime().toPlainDateTime():null;
        },
        toPlainDate(){
            return isSupportTemporal?this.toZonedDateTime().toPlainDate():null;
        },
        toPlainYearMonth(){
            return isSupportTemporal?this.toPlainDate().toPlainYearMonth():null;
        },
        toPlainMonthDay(){
            return isSupportTemporal?this.toPlainDate().toPlainMonthDay():null;
        },
        toPlainTime(){
            return isSupportTemporal?this.toZonedDateTime().toPlainTime():null;
        }
    });

    proto.onInit(function(...argu){
        let params = argu.slice(0);

        if(params.length&&params[0]){
            if(params.length==1){
                let param = params[0];
                if(isSupportTemporal){
                    if(isString(param)){
                        let matchs = param.match(/(\d{1,4})[\-\/](\d{1,2})[\-\/](\d{1,2})([\sT](\d{1,2})?:(\d{1,2})?(:(\d{1,2}))?(\.(\d{1,9}))?)?([+-]\d{2}:\d{2})\[[a-zA-Z\-\/_]+\]/);
                        if(matchs&&Temporal?.ZonedDateTime){
                            try{
                                const zonedDateTime = Temporal.ZonedDateTime.from(param);
                                // 旧版提案实现无 timeZoneId,回退到 timeZone 对象字符串
                                const zoneId = zonedDateTime.timeZoneId ?? String(zonedDateTime.timeZone);
                                this._date = new Date(zonedDateTime.epochMilliseconds);
                                this._timezone = zoneId;
                                this._offset = zonedDateTime.offsetNanoseconds/1e6 + this._date.getTimezoneOffset()*60000;
                            }catch(e){}    // 非法时区名等,保留 parse 结果
                        }
                    }else if(isInstant(param)){
                        const instant = param;
                        this._date = new Date(instant.epochMilliseconds);
                    }else{
                        if(isPlainYearMonth(param)){
                            const PlainYearMonth = param;
                            const Day = 1;
                            param = PlainYearMonth.toPlainDate({day:Day});
                        }else if(isPlainMonthDay(param)){
                            const Year = 1970;
                            const PlainMonthDay = param;
                            param = PlainMonthDay.toPlainDate({year:Year});
                        }
                        if(isPlainDateTime(param)){
                            const plainDateTime = param;
                            param = plainDateTime.toZonedDateTime(this.getTimezone());
                        }else if(isPlainDate(param)){
                            const plainDate = param;
                            const plainTime = Temporal.PlainTime.from('00:00:00');
                            param = plainDate.toPlainDateTime(plainTime).toZonedDateTime(this.getTimezone());
                        }else if(isPlainTime(param)){
                            const plainDate = Temporal.Now.plainDateISO();
                            const plainTime = param;
                            param = plainDate.toPlainDateTime(plainTime).toZonedDateTime(this.getTimezone());
                        }
                        if(isZonedDateTime(param)){
                            const zonedDateTime = param;
                            const zoneId = zonedDateTime.timeZoneId ?? String(zonedDateTime.timeZone);
                            this._date = new Date(zonedDateTime.epochMilliseconds);
                            this._timezone = zoneId;
                            this._offset = zonedDateTime.offsetNanoseconds/1e6 + this._date.getTimezoneOffset()*60000;
                        }
                    }
                }
            }
        }
        // 匹配成功时 _date 已是绝对时间戳,_offset 为目标时区相对本地的偏移,无需再修正
    });
}