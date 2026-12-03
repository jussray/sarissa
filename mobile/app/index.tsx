import {useState} from 'react';
import {ScrollView,View,Text,TextInput,Pressable,StyleSheet} from 'react-native';
import {fields,assessReview,type ReviewField} from '../review.mjs';
const labels:Record<ReviewField,string>={scope:'Review scope',owner:'Responsible reviewer',control:'Defensive control',observation:'Manual observation',evidence:'Redacted evidence reference',next:'Recommended review or remediation'};
export default function Home(){
 const [input,setInput]=useState<Partial<Record<ReviewField,string>>>({});
 const result=assessReview(input);
 return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
 <Text style={s.title}>Defensive assessment</Text>
 <Text style={s.copy}>Document existing defensive observations using synthetic or redacted material. This offline worksheet does not scan, test, contact systems, verify evidence or authorize operations. Do not enter secrets or personal data.</Text>
 {fields.map(key=><View key={key}><Text style={s.label}>{labels[key]}</Text><TextInput accessibilityLabel={labels[key]} multiline maxLength={2000} value={input[key]||''} onChangeText={v=>setInput(p=>({...p,[key]:v}))} style={s.input}/></View>)}
 <View style={s.panel} accessibilityLiveRegion="polite"><Text style={s.label}>{result.status==='INCOMPLETE'?'Incomplete record':'Ready for manual review'}</Text><Text style={s.copy}>{result.missing.map(k=>labels[k]).join(', ')||'A responsible reviewer must independently evaluate the observation.'}</Text><Text style={s.copy}>Evidence: unverified. Authority: none.</Text></View>
 <Pressable accessibilityRole="button" style={s.button} onPress={()=>setInput({})}><Text style={s.label}>Clear worksheet</Text></Pressable>
 </ScrollView>;
}
const s=StyleSheet.create({page:{padding:20,gap:16,backgroundColor:'#0e191e',flexGrow:1},title:{fontSize:25,fontWeight:'700',color:'#e6f4ef'},copy:{fontSize:16,lineHeight:23,color:'#b6cbc8'},label:{fontSize:15,fontWeight:'600',color:'#e6f4ef'},input:{minHeight:72,borderWidth:1,borderColor:'#607c79',borderRadius:10,color:'#fff',padding:12,marginTop:6,textAlignVertical:'top'},panel:{backgroundColor:'#1c3235',padding:16,borderRadius:12,gap:8},button:{padding:14,borderWidth:1,borderColor:'#769f95',borderRadius:10}});
