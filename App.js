import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
} from 'react-native';
import axios from 'axios';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

// 1. Axios instance with request & response interceptors
const api = axios.create({
  baseURL: 'https://jsonplaceholder.typicode.com',
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  // Real app mein yahan SecureStore se token attach hota hai:
  // config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Yahan token refresh ya logout logic chalta hai
      console.log('Session expired (401)');
    }
    return Promise.reject(error);
  }
);

const queryClient = new QueryClient();

function PostsScreen() {
  const [title, setTitle] = useState('');
  const client = useQueryClient();

  // 2. GET data with automatic caching & loading/error states
  const {
    data: posts = [],
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['posts'],
    queryFn: async () => {
      const res = await api.get('/posts?_limit=10');
      return res.data;
    },
  });

  // 3. POST data with useMutation
  const createPostMutation = useMutation({
    mutationFn: async (newTitle) => {
      const res = await api.post('/posts', {
        title: newTitle,
        body: 'React Query test post',
        userId: 1,
      });
      return res.data;
    },
    onSuccess: (createdPost) => {
      // Cache update karna taaki naya post turant list mein dikhe
      client.setQueryData(['posts'], (old = []) => [
        { ...createdPost, id: Date.now() },
        ...old,
      ]);
      setTitle('');
    },
  });

  const handleAdd = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    createPostMutation.mutate(trimmed);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerBox}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.infoText}>Posts load ho rahe hain...</Text>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerBox}>
        <Text style={styles.errorText}>Posts load nahi ho paye.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => refetch()}>
          <Text style={styles.btnText}>Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Text style={styles.heading}>TanStack Query Posts</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Naya post title likhein..."
          placeholderTextColor="#888"
          value={title}
          onChangeText={setTitle}
        />
        <TouchableOpacity
          style={styles.btn}
          onPress={handleAdd}
          disabled={createPostMutation.isPending}
        >
          <Text style={styles.btnText}>
            {createPostMutation.isPending ? '...' : 'Post'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id.toString()}
        onRefresh={refetch}
        refreshing={isRefetching}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PostsScreen />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f7fb',
    gap: 12,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
  },
  btn: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 15,
  },
  listContent: {
    gap: 10,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  infoText: {
    fontSize: 15,
    color: '#4b5563',
  },
  errorText: {
    fontSize: 15,
    color: '#dc2626',
  },
});