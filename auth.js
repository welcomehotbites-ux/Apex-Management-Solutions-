$('loginForm').addEventListener('submit',async e=>{
 e.preventDefault();
 msg('لاگ اِن ہو رہا ہے…');
 try{
  const id=$('loginIdentifier').value.trim();
  const pass=$('loginPassword').value;

  if(!id || !pass) throw new Error('ای میل یا یوزر نیم اور پاس ورڈ درج کریں۔');

  let user;

  if(id.includes('@')){
   const {data,error}=await client.auth.signInWithPassword({
    email:id,
    password:pass
   });
   if(error) throw error;
   user=data.user;
  }else{
   if(/^\+?[0-9 ()-]{8,}$/.test(id)){
    throw new Error('فی الحال فون کے بجائے ای میل یا یوزر نیم استعمال کریں۔');
   }

   const {data,error}=await client.functions.invoke(
    'login-with-username',
    {body:{username:id,password:pass}}
   );

   if(error || data?.error || !data?.session){
    throw new Error(data?.error || error?.message || 'لاگ اِن ناکام ہوگیا۔');
   }

   const {data:sessionData,error:sessionError}=await client.auth.setSession({
    access_token:data.session.access_token,
    refresh_token:data.session.refresh_token
   });

   if(sessionError) throw sessionError;
   user=sessionData.user;
  }

  await afterLogin(user);
  msg('لاگ اِن کامیاب ہوگیا۔');
 }catch(err){
  msg(err.message || 'لاگ اِن نہیں ہو سکا۔');
 }
});
