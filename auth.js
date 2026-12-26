$('forgotPasswordBtn').onclick=async()=>{
 const id=$('loginIdentifier').value.trim();
 if(!id.includes('@')){
  msg('پاس ورڈ ریکوری کے لیے اپنا رجسٹرڈ ای میل درج کریں۔');
  return;
 }
 try{
  const {error}=await client.auth.resetPasswordForEmail(id,{
   redirectTo:location.origin+location.pathname
  });
  if(error)throw error;
  msg('پاس ورڈ تبدیل کرنے کا لنک ای میل کر دیا گیا۔');
 }catch(e){
  msg(e.message);
 }
};
