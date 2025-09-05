// src/components/VideoUploader.tsx
import React, { useState, useEffect, useRef } from "react";
import { View, Button, Text, StyleSheet, FlatList, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { storageInstance, db } from "../../firebaseConfig";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { collection, addDoc, serverTimestamp, getDocs, query, orderBy } from "firebase/firestore";
import VideoCard from "../VideoCard";
import { Video, AVPlaybackStatus } from "expo-av";

interface VideoItem {
  id: string;
  url: string;
  createdAt?: number;
}

export default function VideoUploader() {
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const videoRef = useRef<Video>(null);

  // Request permissions and fetch all videos on mount
  useEffect(() => {
    (async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission required", "Media library permissions are required to pick a video.");
      }
    })();

    fetchVideos();
  }, []);

  // Pick a video
  const pickVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedUri = result.assets[0].uri;

        // Load video to check duration
        if (videoRef.current) {
          await videoRef.current.loadAsync({ uri: selectedUri });
          const status = await videoRef.current.getStatusAsync();

          if ("durationMillis" in status && status.durationMillis) {
            if (status.durationMillis > 2 * 60 * 1000) {
              Alert.alert("❌ Video too long", "Please select a video shorter than 2 minutes.");
              return;
            }
          }
        }

        setVideoUri(selectedUri);
      } else {
        console.log("User cancelled video picker");
      }
    } catch (error) {
      console.error("Error picking video:", error);
      Alert.alert("❌ Error picking video", String(error));
    }
  };

  // Upload video to Firebase Storage
  const uploadVideo = async () => {
    if (!videoUri) return;

    try {
      setUploading(true);
      setProgress(0);

      const filename = `videos/${Date.now()}.mp4`;
      const response = await fetch(videoUri);
      const blob = await response.blob();
      const storageRef = ref(storageInstance, filename);
      const uploadTask = uploadBytesResumable(storageRef, blob);

      // Track progress
      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const percent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setProgress(Math.round(percent));
        },
        (error) => {
          console.error(error);
          setUploading(false);
          setProgress(0);
          Alert.alert("❌ Upload failed", String(error));
        }
      );

      // Wait for completion
      await new Promise<void>((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          undefined,
          (err) => reject(err),
          () => resolve()
        );
      });

      const url = await getDownloadURL(storageRef);

      // Save to Firestore
      await addDoc(collection(db, "videos"), {
        url,
        createdAt: serverTimestamp(),
      });

      setUploading(false);
      setProgress(0);
      setVideoUri(null);

      await fetchVideos();
      Alert.alert("✅ Uploaded!", "Video uploaded successfully.");
    } catch (error) {
      console.error(error);
      setUploading(false);
      setProgress(0);
      Alert.alert("❌ Upload failed", String(error));
    }
  };

  // Fetch all videos
  const fetchVideos = async () => {
    setFetching(true);
    try {
      const q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);

      const list: VideoItem[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          url: data.url,
          createdAt: data.createdAt ? data.createdAt.toMillis() : Date.now(),
        };
      });

      setVideos(list);
    } catch (error) {
      console.error("Error fetching videos:", error);
      Alert.alert("❌ Failed to fetch videos", String(error));
    } finally {
      setFetching(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      {/* Hidden video player for duration check */}
      <Video ref={videoRef} style={{ width: 0, height: 0 }} />

      <Button title="Pick a Video" onPress={pickVideo} />

      {videoUri && (
        <View style={{ marginVertical: 20 }}>
          <VideoCard uri={videoUri} />
        </View>
      )}

      <Button
        title="Upload to Firebase"
        onPress={uploadVideo}
        disabled={!videoUri || uploading}
      />

      {(uploading || fetching) && (
        <View style={{ marginTop: 20, alignItems: "center" }}>
          <Text>{uploading ? `Uploading: ${progress}%` : `Loading videos...`}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progress, { width: `${progress}%` }]} />
          </View>
        </View>
      )}

      <View style={{ marginTop: 30, flex: 1 }}>
        {!fetching && videos.length === 0 && <Text>No videos uploaded yet.</Text>}

        {!fetching && videos.length > 0 && (
          <FlatList
            data={videos}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={{ marginVertical: 10 }}>
                <VideoCard uri={item.url} />
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  progressBar: {
    height: 20,
    width: "80%",
    backgroundColor: "#e0e0e0",
    borderRadius: 10,
    marginTop: 10,
  },
  progress: {
    height: "100%",
    backgroundColor: "#4caf50",
    borderRadius: 10,
  },
});
