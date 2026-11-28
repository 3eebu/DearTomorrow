'use client';

import type {ComponentPropsWithoutRef} from 'react';
import {useFormStatus} from 'react-dom';

type AuthSubmitProps=Pick<ComponentPropsWithoutRef<'button'>,
  'children'|'className'|'disabled'|'name'|'value'|'aria-label'
>&{pendingLabel:string};

export function AuthSubmit({children,disabled,name,value,pendingLabel,'aria-label':label,...props}:AuthSubmitProps) {
  const {pending,data}=useFormStatus();
  const submitting=pending&&(!name||data?.get(name)===value);
  return <>
    <button {...props} type="submit" name={name} value={value} disabled={disabled||pending}
      aria-busy={submitting} aria-label={submitting?pendingLabel:label}>
      {submitting?pendingLabel:children}
    </button>
    <span className="dt-auth-status" role="status">{submitting?pendingLabel:''}</span>
  </>;
}
