import { IsInt, IsString, Matches, Max, Min } from 'class-validator';

export class ExplainDto {
  @IsString() @Matches(/^[A-Za-z0-9_-]{1,32}$/)
  patient_id: string;

  @IsInt() @Min(0) @Max(2000)
  hour: number;
}
