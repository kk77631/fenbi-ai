using System;
using System.IO;
using System.Reflection;
using System.Text;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
using Map=System.Collections.Generic.Dictionary<string,object>;

// Build with Study.cs and /main:CacheRegression in a fresh temporary directory.
class CacheRegression {
 static object Call(string method,params object[] args){
  return typeof(Study).GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);
 }
 static void Check(bool ok,string test){if(!ok)throw new Exception(test);}
 static void Main(){
  string root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"cache");
  if(Directory.Exists(root))throw new Exception("Run in a fresh test directory");
  const int total=67;
  long bytes=0;
  var json=new JavaScriptSerializer();
  for(int i=1;i<=total;i++){
   string dir=Path.Combine(root,i.ToString("x32"));
   Directory.CreateDirectory(dir);
   byte[] meta=ProtectedData.Protect(Encoding.UTF8.GetBytes(json.Serialize(new {title="Paper "+i,url="test"})),null,DataProtectionScope.CurrentUser);
   File.WriteAllBytes(Path.Combine(dir,"paper.bin"),meta);
   string answer=Path.Combine(dir,"1-"+i.ToString("x32")+".bin");
   File.WriteAllBytes(answer,meta);
   File.SetLastWriteTimeUtc(answer,new DateTime(2020,1,1,0,0,0,DateTimeKind.Utc).AddMinutes(i));
   File.WriteAllText(Path.Combine(dir,"ignore.bin"),"ignored");
   if(i==total){File.WriteAllBytes(Path.Combine(dir,"review.bin"),meta);bytes+=meta.Length;}
   bytes+=meta.Length*2;
  }
  foreach(int offset in new[]{0,64,67,100}){
   dynamic result=Call("Run",new Map{{"action","cacheList"},{"offset",offset.ToString()}});
   Check(result.total==total&&result.bytes==bytes,"metadata");
   System.Collections.Generic.List<Map> rows=result.papers;
   Check(rows.Count==Math.Min(64,Math.Max(total-offset,0)),"page size");
   for(int i=0;i<rows.Count;i++)
    Check((bool)rows[i]["hasReview"]==(offset+i==0)&&(string)rows[i]["title"]=="Paper "+(total-offset-i)&&(int)rows[i]["count"]==1,"sort/order");
  }
  Console.WriteLine("PASS 67 encrypted papers, order, totals, pagination and empty pages");
 }
}
