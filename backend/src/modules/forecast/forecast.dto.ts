import {IsIn,IsUUID} from 'class-validator';
export class ForecastDto {
 @IsUUID() productId!:string;
 @IsIn([7,14,30]) horizon!:7|14|30;
}
