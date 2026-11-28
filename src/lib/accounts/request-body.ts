export class BodyTooLarge extends Error {}

export async function boundedBytes(request:Request,limit:number) {
  const reader=request.body?.getReader();
  if(!reader)throw new Error('A request body is required.');
  const chunks:Uint8Array[]=[];
  let size=0;
  try {
    for(;;) {
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>limit)throw new BodyTooLarge();
      chunks.push(value);
    }
  } finally {await reader.cancel().catch(()=>{});}
  return Buffer.concat(chunks);
}
