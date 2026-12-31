using System;
using System.IO;
using System.Reflection;

// Build with Study.cs and /main:ModelSafetyRegression in a fresh temporary directory.
class ModelSafetyRegression {
 static object Call(string method,params object[] args){
  return typeof(Study).GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);
 }
 static void Check(bool ok,string test){if(!ok)throw new Exception(test);}
 static void Main(){
  foreach(var addr in new[]{"localhost","127.0.0.1","127.3.4.5","[::1]","example.com","127.example.com","192.168.1.2","[2001:db8::1]"}){
   var uri=new Uri("http://"+addr+"/v1");
   Check((bool)Call("LocalHttp",uri)==uri.IsLoopback,addr);
  }
  Console.WriteLine("PASS local HTTP policy");
  foreach(int n in new[]{0,8191,8192,8193,16384}){
   string input=new string('x',n);
   Check((string)Call("ReadLimited",new StringReader(input),8192)==(n>8192?null:input),"response limit");
  }
  Console.WriteLine("PASS bounded responses");
 }
}
