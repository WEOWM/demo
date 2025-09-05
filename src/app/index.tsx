import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { default as VideoListScreen, default as VideoUploader } from "./../components/screen/VideoUploader";

export default function App() {
  const [activeTab, setActiveTab] = useState<"upload" | "list">("upload");

  return (
    <SafeAreaView style={{ flex: 1 }}>
      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "upload" && styles.activeTab]}
          onPress={() => setActiveTab("upload")}
        >
          
          <Text style={styles.tabText}>Upload</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === "list" && styles.activeTab]}
          onPress={() => setActiveTab("list")}
        >
          <Text style={styles.tabText}>Videos</Text>
        </TouchableOpacity>
      </View>

      {/* Active Screen */}
      <View style={{ flex: 1 }}>
        {activeTab === "upload" ? <VideoUploader /> : <VideoListScreen />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#f0f0f0",
  },
  tabButton: {
    flex: 1,
    paddingVertical: 15,
    alignItems: "center",
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: "#4caf50",
    backgroundColor: "#fff",
  },
  tabText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
