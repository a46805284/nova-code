import React, { useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8787";

type Msg = { role: "user" | "assistant"; content: string };
export default function App() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "안녕하세요. NOVA CODE입니다. 프로젝트 폴더를 선택한 뒤 작업을 요청해 주세요." }
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [workspace, setWorkspace] = useState<string | null>(null);

  async function chooseWorkspace() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: false });
      if (!result.canceled && result.assets?.[0]) {
        // iOS document picker grants access to the selected file, not its parent directory.
        // This starter therefore asks for a project ZIP or individual file in the next iteration.
        setWorkspace(result.assets[0].uri);
        Alert.alert("파일 선택됨", "선택한 파일 URI를 연결했습니다. 폴더 단위 접근은 Files 앱 연동 확장 단계에서 추가해야 합니다.");
      }
    } catch {
      Alert.alert("오류", "파일 선택을 완료하지 못했습니다.");
    }
  }

  async function send() {
    const prompt = input.trim();
    if (!prompt || busy) return;
    const next = [...messages, { role: "user" as const, content: prompt }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, workspaceHint: workspace })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "요청 실패");
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (e: any) {
      setMessages([...next, { role: "assistant", content: `연결 오류: ${e.message}\n서버 주소와 백엔드 실행 상태를 확인해 주세요.` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={s.header}>
          <View>
            <Text style={s.brand}>NOVA CODE</Text>
            <Text style={s.sub}>AI SOFTWARE ENGINEER</Text>
          </View>
          <View style={s.status}><View style={s.dot}/><Text style={s.statusText}>READY</Text></View>
        </View>
        <View style={s.toolbar}>
          <TouchableOpacity style={s.toolBtn} onPress={chooseWorkspace}>
            <Text style={s.toolText}>＋ 프로젝트 파일 선택</Text>
          </TouchableOpacity>
          <Text style={s.workspace} numberOfLines={1}>{workspace ? "파일 연결됨" : "프로젝트 미연결"}</Text>
        </View>
        <ScrollView style={s.chat} contentContainerStyle={s.chatContent}>
          {messages.map((m, i) => (
            <View key={i} style={[s.bubble, m.role === "user" ? s.userBubble : s.aiBubble]}>
              <Text style={s.role}>{m.role === "user" ? "YOU" : "NOVA AI"}</Text>
              <Text style={s.message}>{m.content}</Text>
            </View>
          ))}
          {busy && <View style={s.loading}><ActivityIndicator color="#B69CFF"/><Text style={s.loadingText}>NOVA가 작업 중입니다…</Text></View>}
        </ScrollView>
        <View style={s.composer}>
          <TextInput
            value={input} onChangeText={setInput} placeholder="만들고 싶은 기능이나 수정할 코드를 입력하세요..."
            placeholderTextColor="#777789" multiline style={s.input}
          />
          <TouchableOpacity onPress={send} disabled={busy || !input.trim()} style={[s.send, (busy || !input.trim()) && s.disabled]}>
            <Text style={s.sendText}>↑</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.foot}>NOVA CODE · 모델 사용량 및 API 요금이 발생할 수 있습니다.</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#09090F"}, flex:{flex:1}, header:{paddingHorizontal:20,paddingTop:16,paddingBottom:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center",borderBottomWidth:1,borderColor:"#242432"},
  brand:{color:"#F7F4FF",fontSize:22,fontWeight:"900",letterSpacing:2},sub:{color:"#9186B4",fontSize:9,letterSpacing:2,marginTop:3},
  status:{flexDirection:"row",alignItems:"center",gap:7,backgroundColor:"#171A20",paddingHorizontal:11,paddingVertical:7,borderRadius:20},dot:{width:7,height:7,borderRadius:4,backgroundColor:"#70D6A3"},statusText:{color:"#A7E7C4",fontSize:10,fontWeight:"700"},
  toolbar:{padding:14,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},toolBtn:{backgroundColor:"#211B35",borderWidth:1,borderColor:"#57438B",paddingHorizontal:12,paddingVertical:9,borderRadius:10},toolText:{color:"#D8C9FF",fontSize:12,fontWeight:"700"},workspace:{color:"#858497",fontSize:11,flex:1,textAlign:"right",marginLeft:10},
  chat:{flex:1},chatContent:{padding:16,gap:12},bubble:{padding:14,borderRadius:16,maxWidth:"92%"},userBubble:{alignSelf:"flex-end",backgroundColor:"#30234C",borderBottomRightRadius:5},aiBubble:{alignSelf:"flex-start",backgroundColor:"#171720",borderWidth:1,borderColor:"#292838",borderBottomLeftRadius:5},
  role:{color:"#A991E8",fontSize:9,fontWeight:"900",letterSpacing:1,marginBottom:7},message:{color:"#F1EFF8",fontSize:14,lineHeight:21},loading:{flexDirection:"row",alignItems:"center",gap:9,padding:12},loadingText:{color:"#AAA2BD",fontSize:12},
  composer:{margin:14,marginBottom:8,backgroundColor:"#171720",borderWidth:1,borderColor:"#393348",borderRadius:16,padding:8,flexDirection:"row",alignItems:"flex-end"},input:{flex:1,color:"#F4F0FF",maxHeight:120,minHeight:42,paddingHorizontal:9,paddingVertical:10,fontSize:14},send:{width:40,height:40,borderRadius:12,backgroundColor:"#8B5CF6",alignItems:"center",justifyContent:"center"},disabled:{opacity:.4},sendText:{color:"white",fontSize:24,fontWeight:"700",marginTop:-3},foot:{color:"#5F5B6C",fontSize:9,textAlign:"center",paddingBottom:8}
});
