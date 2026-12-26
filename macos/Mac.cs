using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using Map=System.Collections.Generic.Dictionary<string,object>;

partial class Study {
 const string Host="com.fenbi.study.lite";
 static void RegisterMac(bool install){
  if(!OperatingSystem.IsMacOS())throw new PlatformNotSupportedException();
  string path=Environment.ProcessPath;
  if(Path.GetFileName(path)!="Study")throw new InvalidOperationException("Run the Study executable.");
  string manifest=json.Serialize(new {name=Host,description="Fenbi Study",path,type="stdio",allowed_origins=new[]{Origin}});
  var files=new[]{"Google/Chrome","Microsoft Edge"}.Select(browser=>Path.Combine(Path.GetDirectoryName(dataDir),browser,"NativeMessagingHosts",Host+".json")).ToArray();
  foreach(string f in files){
   if(new FileInfo(f).LinkTarget!=null || (File.Exists(f)&&Get(json.Deserialize<Map>(File.ReadAllText(f)),"path")!=path))
    throw new IOException("A different installation already uses this host name.");
  }
  foreach(string f in files){
   if(!install){File.Delete(f);continue;}
   Directory.CreateDirectory(Path.GetDirectoryName(f));
   string tmp=f+Guid.NewGuid().ToString("N")+".tmp";
   try{File.WriteAllText(tmp,manifest);File.Move(tmp,f,true);}finally{File.Delete(tmp);}
  }
 }

 // Keep the shared host's dictionary, IList and Int32 contract on modern .NET.
 sealed class JavaScriptSerializer {
  public int MaxJsonLength;
  static readonly JsonSerializerOptions options=new(){Encoder=System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,MaxDepth=100};
  public string Serialize(object value){
   string text=JsonSerializer.Serialize(value,options);
   if(text.Length>MaxJsonLength)throw new InvalidOperationException();
   return text;
  }
  public T Deserialize<T>(string text)=>(T)DeserializeObject(text);
  public object DeserializeObject(string text){
   if(text.Length>MaxJsonLength)throw new InvalidOperationException();
   try{using var doc=JsonDocument.Parse(text,new JsonDocumentOptions{MaxDepth=100});return Read(doc.RootElement);}
   catch(JsonException e){throw new FormatException("Invalid JSON",e);}
  }
  static object Read(JsonElement e){
   switch(e.ValueKind){
    case JsonValueKind.Object:
     var map=new Map();foreach(var p in e.EnumerateObject())map[p.Name]=Read(p.Value);return map;
    case JsonValueKind.Array:return e.EnumerateArray().Select(Read).ToArray();
    case JsonValueKind.String:return e.GetString();
    case JsonValueKind.Number:
     if(e.TryGetInt32(out int i))return i;
     if(e.TryGetInt64(out long l))return l;
     if(e.TryGetDecimal(out decimal d))return d;
     return e.GetDouble();
    case JsonValueKind.Null:return null;
    default:return e.GetBoolean();
   }
  }
 }

 // Key material stays inside the host and the login keychain, never in command arguments.
 const string Security="/System/Library/Frameworks/Security.framework/Security";
 [DllImport(Security)] static extern int SecKeychainFindGenericPassword(IntPtr chain,uint sl,byte[] service,uint al,byte[] account,out uint length,out IntPtr data,IntPtr item);
 [DllImport(Security)] static extern int SecKeychainAddGenericPassword(IntPtr chain,uint sl,byte[] service,uint al,byte[] account,uint length,byte[] data,IntPtr item);
 [DllImport(Security)] static extern int SecKeychainItemFreeContent(IntPtr attrs,IntPtr data);
 static AesGcm Cipher(bool create){
  var service=Encoding.UTF8.GetBytes(Host);var account=Encoding.UTF8.GetBytes("local-v1");
  byte[] key=new byte[32];
  try{
   for(int n=0;n<2;n++){
    int status=SecKeychainFindGenericPassword(IntPtr.Zero,(uint)service.Length,service,(uint)account.Length,account,out uint len,out IntPtr ptr,IntPtr.Zero);
    if(status==0){
     try{if(len!=32)throw new CryptographicException();Marshal.Copy(ptr,key,0,32);}
     finally{SecKeychainItemFreeContent(IntPtr.Zero,ptr);}
     return new AesGcm(key,16);
    }
    if(status!=-25300||!create||n!=0)break;
    RandomNumberGenerator.Fill(key);
    status=SecKeychainAddGenericPassword(IntPtr.Zero,(uint)service.Length,service,(uint)account.Length,account,32,key,IntPtr.Zero);
    if(status==0)return new AesGcm(key,16);
    if(status!=-25299)break; // Another host may have just created it.
   }
   throw new CryptographicException();
  }finally{CryptographicOperations.ZeroMemory(key);}
 }
 static byte[] Seal(byte[] data){
  using var cipher=Cipher(true);
  byte[] result=new byte[data.Length+28];
  RandomNumberGenerator.Fill(result.AsSpan(0,12));
  cipher.Encrypt(result.AsSpan(0,12),data,result.AsSpan(28),result.AsSpan(12,16));
  return result;
 }
 static byte[] OpenData(byte[] data){
  if(data.Length<28)throw new CryptographicException();
  using var cipher=Cipher(false);
  byte[] result=new byte[data.Length-28];
  cipher.Decrypt(data.AsSpan(0,12),data.AsSpan(28),data.AsSpan(12,16),result);
  return result;
 }
}
