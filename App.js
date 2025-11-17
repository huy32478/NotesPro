import React, { useState, createContext, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// ================== Notes Context ==================
const NotesContext = createContext();

const TAG_OPTIONS = ['Work', 'Personal', 'Study', 'Important'];

function NotesProvider({ children }) {
  const [notes, setNotes] = useState([]);

  const addNote = ({ title, content, tags }) => {
    const newNote = {
      id: Date.now().toString(),
      title,
      content,
      tags,
      pinned: false,
      createdAt: new Date().toISOString().split('T')[0], // yyyy-mm-dd
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  const updateNote = (id, { title, content, tags }) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id ? { ...note, title, content, tags } : note
      )
    );
  };

  const deleteNote = (id) => {
    setNotes((prev) => prev.filter((note) => note.id !== id));
  };

  const togglePin = (id) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned } : note
      )
    );
  };

  return (
    <NotesContext.Provider
      value={{ notes, addNote, updateNote, deleteNote, togglePin }}
    >
      {children}
    </NotesContext.Provider>
  );
}

const useNotes = () => useContext(NotesContext);

// ================== Tag Selector Component ==================
function TagSelector({ selectedTags, onChange }) {
  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      onChange(selectedTags.filter((t) => t !== tag));
    } else {
      onChange([...selectedTags, tag]);
    }
  };

  return (
    <View style={styles.tagContainer}>
      {TAG_OPTIONS.map((tag) => {
        const isSelected = selectedTags.includes(tag);
        return (
          <TouchableOpacity
            key={tag}
            style={[styles.tagItem, isSelected && styles.tagItemSelected]}
            onPress={() => toggleTag(tag)}
          >
            <Text
              style={[
                styles.tagText,
                isSelected && styles.tagTextSelected,
              ]}
            >
              {tag}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ================== Rich Text Toolbar (simple Markdown-like) ==================
function RichTextToolbar({ onFormat }) {
  return (
    <View style={styles.toolbarContainer}>
      <TouchableOpacity
        style={styles.toolbarButton}
        onPress={() => onFormat('bold')}
      >
        <Text style={styles.toolbarButtonText}>B</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.toolbarButton}
        onPress={() => onFormat('italic')}
      >
        <Text style={styles.toolbarButtonText}>I</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.toolbarButton}
        onPress={() => onFormat('underline')}
      >
        <Text style={styles.toolbarButtonText}>U</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Cách hoạt động:
 * - Khi bôi đen đoạn text trong TextInput, bấm B/I/U
 * - App sẽ tự chèn ký hiệu:
 *   - **bold**
 *   - *italic*
 *   - __underline__
 * - Text vẫn hiển thị như bình thường trong TextInput,
 *   nhưng bạn có thể xử lý markup này khi hiển thị chi tiết
 */

// ================== Screens ==================
const Stack = createNativeStackNavigator();

// ----- 1. NotesListScreen -----
function NotesListScreen({ navigation }) {
  const { notes, deleteNote, togglePin } = useNotes();
  const [search, setSearch] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState('All');

  const confirmDelete = (id) => {
    Alert.alert(
      'Xóa ghi chú',
      'Bạn có chắc muốn xóa?',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive', onPress: () => deleteNote(id) },
      ],
      { cancelable: true }
    );
  };

  const filteredNotes = notes
    .filter((note) =>
      note.title.toLowerCase().includes(search.toLowerCase())
    )
    .filter((note) =>
      selectedTagFilter === 'All'
        ? true
        : note.tags.includes(selectedTagFilter)
    )
    .sort((a, b) => {
      // Pin lên đầu
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      // Mới nhất lên trên
      return b.createdAt.localeCompare(a.createdAt);
    });

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.noteItem}
      onPress={() => navigation.navigate('EditNote', { noteId: item.id })}
    >
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle}>
          {item.pinned ? '📌 ' : ''}
          {item.title || '(Không tiêu đề)'}
        </Text>
        <Text style={styles.noteDate}>{item.createdAt}</Text>
      </View>
      <Text style={styles.notePreview} numberOfLines={2}>
        {item.content || '(Không có nội dung)'}
      </Text>
      <View style={styles.noteFooter}>
        <View style={styles.noteTagsRow}>
          {item.tags.map((tag) => (
            <View key={tag} style={styles.noteTagBadge}>
              <Text style={styles.noteTagText}>{tag}</Text>
            </View>
          ))}
        </View>
        <View style={styles.noteActionsRow}>
          <TouchableOpacity
            style={styles.pinButton}
            onPress={() => togglePin(item.id)}
          >
            <Text style={styles.pinButtonText}>
              {item.pinned ? 'Unpin' : 'Pin'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => confirmDelete(item.id)}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.listHeader}>
        <Text style={styles.screenTitle}>Notes Pro</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AddNote')}
        >
          <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        placeholder="Tìm kiếm theo tiêu đề..."
        style={styles.searchInput}
        value={search}
        onChangeText={setSearch}
      />

      {/* Tag Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tagFilterScroll}
      >
        <TouchableOpacity
          style={[
            styles.tagFilterItem,
            selectedTagFilter === 'All' && styles.tagFilterItemSelected,
          ]}
          onPress={() => setSelectedTagFilter('All')}
        >
          <Text
            style={[
              styles.tagFilterText,
              selectedTagFilter === 'All' && styles.tagFilterTextSelected,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {TAG_OPTIONS.map((tag) => (
          <TouchableOpacity
            key={tag}
            style={[
              styles.tagFilterItem,
              selectedTagFilter === tag && styles.tagFilterItemSelected,
            ]}
            onPress={() => setSelectedTagFilter(tag)}
          >
            <Text
              style={[
                styles.tagFilterText,
                selectedTagFilter === tag && styles.tagFilterTextSelected,
              ]}
            >
              {tag}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Chưa có ghi chú nào.</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 16 }}
      />
    </SafeAreaView>
  );
}

// ----- 2. AddNoteScreen -----
function AddNoteScreen({ navigation }) {
  const { addNote } = useNotes();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [selectedTags, setSelectedTags] = useState([]);

  const handleSave = () => {
    if (!title.trim() && !content.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tiêu đề hoặc nội dung.');
      return;
    }
    addNote({ title, content, tags: selectedTags });
    navigation.goBack();
  };

  const handleFormat = (format) => {
    if (!content) return;
    const { start, end } = selection;
    if (start === end) return; // không bôi đen thì bỏ qua

    let marker = '';
    if (format === 'bold') marker = '**';
    if (format === 'italic') marker = '*';
    if (format === 'underline') marker = '__';

    const before = content.slice(0, start);
    const selectedText = content.slice(start, end);
    const after = content.slice(end);

    const newText = `${before}${marker}${selectedText}${marker}${after}`;
    setContent(newText);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={styles.screenTitle}>Thêm Ghi Chú</Text>

        <Text style={styles.label}>Tiêu đề</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập tiêu đề..."
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Nội dung</Text>
        <RichTextToolbar onFormat={handleFormat} />
        <TextInput
          style={[styles.input, styles.contentInput]}
          placeholder="Nhập nội dung..."
          value={content}
          onChangeText={setContent}
          multiline
          onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
        />

        <Text style={styles.label}>Tags</Text>
        <TagSelector
          selectedTags={selectedTags}
          onChange={setSelectedTags}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ----- 3. EditNoteScreen -----
function EditNoteScreen({ route, navigation }) {
  const { noteId } = route.params;
  const { notes, updateNote } = useNotes();
  const note = notes.find((n) => n.id === noteId);

  const [title, setTitle] = useState(note ? note.title : '');
  const [content, setContent] = useState(note ? note.content : '');
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [selectedTags, setSelectedTags] = useState(note ? note.tags : []);

  if (!note) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.emptyText}>Ghi chú không tồn tại.</Text>
      </SafeAreaView>
    );
  }

  const handleUpdate = () => {
    if (!title.trim() && !content.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tiêu đề hoặc nội dung.');
      return;
    }
    updateNote(noteId, { title, content, tags: selectedTags });
    navigation.goBack();
  };

  const handleFormat = (format) => {
    if (!content) return;
    const { start, end } = selection;
    if (start === end) return;

    let marker = '';
    if (format === 'bold') marker = '**';
    if (format === 'italic') marker = '*';
    if (format === 'underline') marker = '__';

    const before = content.slice(0, start);
    const selectedText = content.slice(start, end);
    const after = content.slice(end);

    const newText = `${before}${marker}${selectedText}${marker}${after}`;
    setContent(newText);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={styles.screenTitle}>Chỉnh Sửa Ghi Chú</Text>

        <Text style={styles.label}>Tiêu đề</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập tiêu đề..."
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Nội dung</Text>
        <RichTextToolbar onFormat={handleFormat} />
        <TextInput
          style={[styles.input, styles.contentInput]}
          placeholder="Nhập nội dung..."
          value={content}
          onChangeText={setContent}
          multiline
          onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
        />

        <Text style={styles.label}>Tags</Text>
        <TagSelector
          selectedTags={selectedTags}
          onChange={setSelectedTags}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleUpdate}>
          <Text style={styles.saveButtonText}>Update</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ================== App Root ==================
export default function App() {
  return (
    <NotesProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="NotesList" component={NotesListScreen} />
          <Stack.Screen name="AddNote" component={AddNoteScreen} />
          <Stack.Screen name="EditNote" component={EditNoteScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </NotesProvider>
  );
}

// ================== Styles ==================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f7',
    paddingHorizontal: 16,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 16,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  addButton: {
    marginLeft: 'auto',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 24,
    color: '#007AFF',
    marginTop: -2,
  },
  searchInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 8,
  },
  tagFilterScroll: {
    marginBottom: 8,
  },
  tagFilterItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ccc',
    marginRight: 8,
  },
  tagFilterItemSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  tagFilterText: {
    fontSize: 13,
    color: '#333',
  },
  tagFilterTextSelected: {
    color: 'white',
  },
  noteItem: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  noteDate: {
    fontSize: 12,
    color: '#888',
  },
  notePreview: {
    fontSize: 14,
    color: '#444',
    marginBottom: 8,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  noteTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  noteTagBadge: {
    backgroundColor: '#eef2ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 4,
  },
  noteTagText: {
    fontSize: 11,
    color: '#3730a3',
  },
  noteActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pinButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
  },
  pinButtonText: {
    fontSize: 13,
    color: '#007AFF',
  },
  deleteButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteButtonText: {
    fontSize: 13,
    color: '#ff3b30',
  },
  emptyContainer: {
    marginTop: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 8,
  },
  contentInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  tagItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ccc',
    marginRight: 8,
    marginBottom: 8,
  },
  tagItemSelected: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  tagText: {
    fontSize: 13,
    color: '#333',
  },
  tagTextSelected: {
    color: 'white',
  },
  toolbarContainer: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  toolbarButton: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
  },
  toolbarButtonText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
