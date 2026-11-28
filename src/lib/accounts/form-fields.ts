type FormFields = Pick<FormData,'get'>;

export function field(form:FormFields,key:string) {
  const value=form.get(key);
  return typeof value==='string'?value:'';
}

export function email(form:FormFields) {
  const value=field(form,'email').trim();
  return value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)?value:null;
}

export const validPassword=(value:string)=>value.length>=10&&value.length<=128;
