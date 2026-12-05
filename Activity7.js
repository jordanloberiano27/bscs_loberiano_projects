import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

//An nagtatakda san ngaran na gagamiton sa pag-save san mga notes sa device.
const STORAGE_KEY = '@persistent_notes';

export default function App() {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadNotes() {
      try {
        const savedNotes = await AsyncStorage.getItem(STORAGE_KEY);
        if (savedNotes !== null) {
          const parsedNotes = JSON.parse(savedNotes);
          if (!Array.isArray(parsedNotes)) {
            throw new Error('Saved notes have an invalid format.');
          }
          if (isMounted) {
            setNotes(parsedNotes);
          }
        }
      } catch (error) {
        if (isMounted) {
          setStorageError(`Could not load notes: ${error.message}`);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadNotes();
    return () => {
      isMounted = false;
    };
  }, []);

  async function saveNotes(nextNotes) {
    setIsSaving(true);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextNotes));
      setNotes(nextNotes);
      setStorageError('');
      return true;
    } catch (error) {
      setStorageError(`Could not save notes: ${error.message}`);
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubmit() {
    if (isLoading || isSaving) {
      return;
    }

    const trimmedText = text.trim();
    if (!trimmedText) {
      setStorageError('Please enter a note before saving.');
      return;
    }

    const nextNotes = editingId
      ? notes.map(note =>
          note.id === editingId ? { ...note, text: trimmedText } : note,
        )
      : [
          { id: `${Date.now()}-${Math.random()}`, text: trimmedText },
          ...notes,
        ];

    if (await saveNotes(nextNotes)) {
      setText('');
      setEditingId(null);
      Keyboard.dismiss();
    }
  }

  function handleEdit(note) {
    setText(note.text);
    setEditingId(note.id);
    setStorageError('');
  }

  async function handleDelete(id) {
    const nextNotes = notes.filter(note => note.id !== id);
    const saved = await saveNotes(nextNotes);
    if (saved && editingId === id) {
      setText('');
      setEditingId(null);
    }
  }

  function cancelEdit() {
    setText('');
    setEditingId(null);
    setStorageError('');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f7f7f5" />
      <View style={styles.container}>
        <Text style={styles.eyebrow}>YOUR SPACE</Text>
        <Text style={styles.title}>Notes</Text>
        <Text style={styles.subtitle}>
          Your notes stay on this device, even after you close the app.
        </Text>

        <View style={styles.editor}>
          <TextInput
            accessibilityLabel="Note text"
            style={styles.input}
            placeholder="Write a note..."
            placeholderTextColor="#8b8b85"
            value={text}
            onChangeText={setText}
            multiline
            textAlignVertical="top"
          />
          <View style={styles.editorActions}>
            {editingId ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={cancelEdit}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleSubmit}
              disabled={isLoading || isSaving}
              style={styles.saveButton}
            >
              <Text style={styles.saveButtonText}>
                {isSaving
                  ? 'Saving...'
                  : editingId
                    ? 'Save changes'
                    : 'Add note'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {storageError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {storageError}
          </Text>
        ) : null}

        <View style={styles.listHeading}>
          <Text style={styles.sectionTitle}>All notes</Text>
          <Text style={styles.count}>{notes.length}</Text>
        </View>

        {isLoading ? (
          <ActivityIndicator
            accessibilityLabel="Loading notes"
            color="#242422"
            style={styles.loader}
          />
        ) : (
          <FlatList
            data={notes}
            keyExtractor={item => item.id}
            contentContainerStyle={
              notes.length === 0 ? styles.emptyList : styles.noteList
            }
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptyText}>
                  Add a note above and it will be saved on your device.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.noteCard}>
                <Text style={styles.noteText}>{item.text}</Text>
                <View style={styles.noteActions}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Edit note: ${item.text}`}
                    onPress={() => handleEdit(item)}
                    disabled={isSaving}
                    style={styles.actionButton}
                  >
                    <Text style={styles.editText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Delete note: ${item.text}`}
                    onPress={() => handleDelete(item.id)}
                    disabled={isSaving}
                    style={styles.actionButton}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f7f7f5',
  },
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
  },
  eyebrow: {
    color: '#686862',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  title: {
    color: '#242422',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 5,
  },
  subtitle: {
    color: '#73736d',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 5,
    marginBottom: 22,
  },
  editor: {
    backgroundColor: '#ffffff',
    borderColor: '#e7e7e2',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  input: {
    color: '#242422',
    fontSize: 16,
    minHeight: 76,
    padding: 0,
  },
  editorActions: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#242422',
    borderRadius: 10,
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  cancelButton: {
    marginRight: 16,
    paddingVertical: 10,
  },
  cancelButtonText: {
    color: '#73736d',
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: '#a3423d',
    fontSize: 13,
    marginTop: 10,
  },
  listHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 28,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#242422',
    fontSize: 18,
    fontWeight: '700',
  },
  count: {
    backgroundColor: '#eaeae6',
    borderRadius: 10,
    color: '#4a4a45',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 9,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  loader: {
    marginTop: 32,
  },
  noteList: {
    paddingBottom: 24,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 52,
  },
  emptyTitle: {
    color: '#242422',
    fontSize: 17,
    fontWeight: '700',
  },
  emptyText: {
    color: '#73736d',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    textAlign: 'center',
  },
  noteCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e7e7e2',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    padding: 16,
  },
  noteText: {
    color: '#373733',
    fontSize: 16,
    lineHeight: 23,
  },
  noteActions: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 11,
  },
  actionButton: {
    marginLeft: 18,
    paddingVertical: 4,
  },
  editText: {
    color: '#4a4a45',
    fontSize: 13,
    fontWeight: '700',
  },
  deleteText: {
    color: '#a3423d',
    fontSize: 13,
    fontWeight: '700',
  },
});
