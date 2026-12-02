
import React, {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import {
  ArrowLeft,
  Plus,
  Trash2,
  ShoppingCart,
  NotebookPen,
  Search,
  Download,
  Share2,
  FileText,
  Check,
  X,
  Pencil,
  ListChecks,
  PackageCheck,
  FileDown,
  ClipboardList,
} from 'lucide-react-native';

import { generatePDF } from 'react-native-html-to-pdf';
import Share from 'react-native-share';

import colors from '../../theme/colors';

import {
  getAllNotes,
  addNote,
  updateNote,
  deleteNote,
  Note,
} from '../../database/repositories/noteRepository';

// =====================================================
// TYPES
// =====================================================

type Props = {
  navigation: any;
};

type FilterType = 'all' | 'notes' | 'shopping';

type PDFType = 'single' | 'all';

// =====================================================
// THEME
// =====================================================

const ACCENT = colors.primaryLight;
const BG = colors.background;
const CARD = colors.surface;
const MUTED = colors.textMuted;
const BORDER = colors.border;

const FILTERS: {
  label: string;
  value: FilterType;
}[] = [
    { label: 'All', value: 'all' },
    { label: 'Notes', value: 'notes' },
    { label: 'Shopping Lists', value: 'shopping' },
  ];

// =====================================================
// HELPERS
// =====================================================

const escapeHTML = (value: string): string => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const getFileName = (value: string): string => {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 45) || 'PocketManager';
};

const getShoppingItems = (content: string): string[] => {
  return content
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean);
};

const getCompletedCount = (content: string): number => {
  return getShoppingItems(content).filter(item =>
    /^\[x\]/i.test(item),
  ).length;
};

const getPlainItem = (item: string): string => {
  return item.replace(/^\[(?:x| )\]\s*/i, '').trim();
};

const formatDate = (): string => {
  return new Date().toLocaleDateString('en-LK', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

// =====================================================
// PDF HTML GENERATOR
// =====================================================

const createPDFHTML = (
  notes: Note[],
  heading: string,
): string => {

  const total = notes.length;

  const content = notes.map((note, index) => {

    const isShopping = Number(note.is_shopping_list) === 1;

    let body = '';

    if (isShopping) {

      const items = getShoppingItems(note.content);

      const completed = getCompletedCount(note.content);

      body = `
        <div class="progress">
          ${completed} of ${items.length} items completed
        </div>

        <div class="items">
          ${items.map(item => {
        const checked = /^\[x\]/i.test(item);
        const itemText = escapeHTML(getPlainItem(item));

        return `
              <div class="item">
                <span class="checkbox">
                  ${checked ? '✓' : ''}
                </span>
                <span class="${checked ? 'completed' : ''}">
                  ${itemText}
                </span>
              </div>
            `;
      }).join('')}
        </div>
      `;

    } else {

      body = `
        <div class="note-content">
          ${escapeHTML(note.content || 'No content').replace(/\n/g, '<br/>')}
        </div>
      `;

    }

    return `
      <div class="note-card">

        <div class="note-top">
          <span class="note-number">
            ${String(index + 1).padStart(2, '0')}
          </span>

          <span class="note-type">
            ${isShopping ? 'SHOPPING LIST' : 'PERSONAL NOTE'}
          </span>
        </div>

        <h2>${escapeHTML(note.title)}</h2>

        ${body}

      </div>
    `;

  }).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8"/>

      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>

      <style>

        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, Helvetica, sans-serif;
          background: #ffffff;
          color: #182235;
          padding: 28px;
          font-size: 12px;
        }

        .header {
          padding-bottom: 22px;
          border-bottom: 2px solid #2563eb;
          margin-bottom: 25px;
        }

        .brand {
          color: #2563eb;
          font-size: 12px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        h1 {
          font-size: 27px;
          margin: 12px 0 6px;
          color: #111827;
        }

        .subtitle {
          color: #64748b;
          font-size: 11px;
        }

        .meta {
          margin-top: 18px;
          padding: 12px;
          background: #f1f5f9;
          border-radius: 8px;
          color: #475569;
        }

        .note-card {
          margin-bottom: 20px;
          padding: 18px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          page-break-inside: avoid;
        }

        .note-top {
          margin-bottom: 12px;
        }

        .note-number {
          color: #2563eb;
          font-weight: bold;
          margin-right: 10px;
        }

        .note-type {
          color: #64748b;
          font-size: 9px;
          font-weight: bold;
          letter-spacing: 1px;
        }

        h2 {
          font-size: 17px;
          color: #111827;
          margin: 0 0 14px;
        }

        .note-content {
          color: #475569;
          font-size: 12px;
          line-height: 1.8;
          white-space: normal;
        }

        .progress {
          color: #2563eb;
          font-size: 10px;
          font-weight: bold;
          margin-bottom: 13px;
        }

        .item {
          padding: 9px 0;
          border-bottom: 1px solid #e2e8f0;
          color: #334155;
          font-size: 12px;
        }

        .checkbox {
          display: inline-block;
          width: 15px;
          height: 15px;
          border: 1px solid #2563eb;
          text-align: center;
          line-height: 14px;
          color: #2563eb;
          margin-right: 9px;
          border-radius: 3px;
        }

        .completed {
          color: #94a3b8;
          text-decoration: line-through;
        }

        .footer {
          margin-top: 30px;
          padding-top: 14px;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          font-size: 9px;
          color: #94a3b8;
        }

      </style>
    </head>

    <body>

      <div class="header">

        <div class="brand">
          POCKETMANAGER
        </div>

        <h1>${escapeHTML(heading)}</h1>

        <div class="subtitle">
          Your personal notes and shopping lists
        </div>

        <div class="meta">
          Generated: ${formatDate()}<br/><br/>
          Total documents: ${total}
        </div>

      </div>

      ${content}

      <div class="footer">
        PocketManager • Your money, under control.
      </div>

    </body>
    </html>
  `;
};

// =====================================================
// MAIN SCREEN
// =====================================================

export default function Notes({ navigation }: Props) {

  // ---------------------------------------------------
  // STATES
  // ---------------------------------------------------

  const [notes, setNotes] = useState<Note[]>([]);

  const [title, setTitle] = useState('');

  const [content, setContent] = useState('');

  const [shopping, setShopping] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);

  const [filter, setFilter] = useState<FilterType>('all');

  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [exporting, setExporting] = useState(false);

  const [showEditor, setShowEditor] = useState(true);

  // ---------------------------------------------------
  // LOAD NOTES
  // ---------------------------------------------------

  const loadNotes = useCallback(async () => {

    try {

      const result = await getAllNotes();

      setNotes(Array.isArray(result) ? result : []);

    } catch (error) {

      console.error('Notes loading error:', error);

      Alert.alert(
        'Loading Error',
        'Unable to load your notes. Please try again.',
      );

    } finally {

      setLoading(false);

    }

  }, []);

  useFocusEffect(
    useCallback(() => {

      loadNotes();

    }, [loadNotes]),
  );

  // ---------------------------------------------------
  // FILTER NOTES
  // ---------------------------------------------------

  const filteredNotes = useMemo(() => {

    let result = [...notes];

    if (filter === 'notes') {

      result = result.filter(
        item => Number(item.is_shopping_list) !== 1,
      );

    } else if (filter === 'shopping') {

      result = result.filter(
        item => Number(item.is_shopping_list) === 1,
      );

    }

    if (search.trim()) {

      const query = search.trim().toLowerCase();

      result = result.filter(item =>

        item.title.toLowerCase().includes(query) ||
        (item.content || '').toLowerCase().includes(query),

      );

    }

    return result;

  }, [notes, filter, search]);

  // ---------------------------------------------------
  // STATISTICS
  // ---------------------------------------------------

  const totalNotes = notes.filter(
    item => Number(item.is_shopping_list) !== 1,
  ).length;

  const totalShopping = notes.filter(
    item => Number(item.is_shopping_list) === 1,
  ).length;

  // ---------------------------------------------------
  // RESET FORM
  // ---------------------------------------------------

  const resetForm = () => {

    setTitle('');
    setContent('');
    setShopping(false);
    setEditingId(null);
    setShowEditor(false);

  };

  // ---------------------------------------------------
  // SAVE NOTE
  // ---------------------------------------------------

  const saveNote = async () => {

    if (!title.trim()) {

      Alert.alert(
        'Title Required',
        'Please enter a title for your note.',
      );

      return;

    }

    if (saving) return;

    setSaving(true);

    try {

      if (editingId !== null) {

        await updateNote(
          editingId,
          title.trim(),
          content.trim(),
          shopping,
        );

      } else {

        await addNote(
          title.trim(),
          content.trim(),
          shopping,
        );

      }

      resetForm();

      await loadNotes();

    } catch (error) {

      console.error('Note save error:', error);

      Alert.alert(
        'Save Failed',
        'Could not save your note. Please try again.',
      );

    } finally {

      setSaving(false);

    }

  };

  // ---------------------------------------------------
  // EDIT NOTE
  // ---------------------------------------------------

  const editNote = (note: Note) => {

    setEditingId(note.id);

    setTitle(note.title);

    setContent(note.content || '');

    setShopping(Number(note.is_shopping_list) === 1);

    setShowEditor(true);

  };

  // ---------------------------------------------------
  // DELETE NOTE
  // ---------------------------------------------------

  const removeNote = (id: number) => {

    Alert.alert(
      'Delete Document',
      'Are you sure you want to permanently delete this document?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',

          onPress: async () => {

            try {

              await deleteNote(id);

              if (editingId === id) {
                resetForm();
              }

              await loadNotes();

            } catch (error) {

              Alert.alert(
                'Error',
                'Unable to delete this document.',
              );

            }

          },
        },
      ],
    );

  };

  // ---------------------------------------------------
  // TOGGLE SHOPPING ITEM
  // ---------------------------------------------------

  const toggleShoppingItem = async (
    note: Note,
    index: number,
  ) => {

    const items = getShoppingItems(note.content || '');

    if (!items[index]) return;

    items[index] = /^\[x\]/i.test(items[index])
      ? items[index].replace(/^\[x\]\s*/i, '[ ] ')
      : items[index].replace(/^\[ \]\s*/i, '[x] ');

    const updatedContent = items.join('\n');

    try {

      await updateNote(
        note.id,
        note.title,
        updatedContent,
        true,
      );

      if (editingId === note.id) {
        setContent(updatedContent);
      }

      await loadNotes();

    } catch (error) {

      Alert.alert(
        'Update Failed',
        'Unable to update shopping item.',
      );

    }

  };


const exportPDF = async () => {
  try {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Please enter a title before exporting.');
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 30px;
            color: #1e293b;
          }
          h1 {
            font-size: 24px;
            margin-bottom: 8px;
          }
          .subtitle {
            color: #64748b;
            font-size: 12px;
            margin-bottom: 25px;
          }
          .content {
            font-size: 14px;
            line-height: 1.8;
            white-space: pre-wrap;
          }
          .footer {
            margin-top: 40px;
            border-top: 1px solid #ddd;
            padding-top: 12px;
            color: #64748b;
            font-size: 11px;
          }
        </style>
      </head>
      <body>
        <h1>${title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</h1>
        <div class="subtitle">
          ${shopping ? 'Shopping List' : 'Personal Note'}
          | ${new Date().toLocaleDateString()}
        </div>
        <div class="content">${content
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</div>
        <div class="footer">Generated by PocketManager</div>
      </body>
      </html>
    `;

    const pdf = await RNHTMLtoPDF.convert({
      html,
      fileName: `PocketManager_${Date.now()}`,
      directory: 'Documents',
      base64: false,
    });

    const generatedPath = pdf?.filePath;

    if (!generatedPath || typeof generatedPath !== 'string') {
      throw new Error('PDF generation returned an empty file path.');
    }

    const fileUrl = generatedPath.startsWith('file://')
      ? generatedPath
      : `file://${generatedPath}`;

    console.log('Generated PDF:', fileUrl);

    await Share.open({
      url: fileUrl,
      type: 'application/pdf',
      title: 'Share PDF',
      subject: title,
      failOnCancel: false,
    });

  } catch (error: any) {
    console.error('PDF export error:', error);

    Alert.alert(
      'PDF Export Failed',
      error?.message || 'Unable to export PDF. Please try again.',
    );
  }
};


  // ---------------------------------------------------
  // ADD NEW NOTE
  // ---------------------------------------------------

  const createNewNote = (isShopping: boolean) => {

    setEditingId(null);

    setTitle('');

    setContent('');

    setShopping(isShopping);

    setShowEditor(true);

  };

  // ---------------------------------------------------
  // RENDER SHOPPING CHECKLIST
  // ---------------------------------------------------

  const renderShoppingContent = (note: Note) => {

    const items = getShoppingItems(note.content || '');

    const completed = getCompletedCount(note.content || '');

    return (

      <View style={styles.shoppingPreview}>

        <View style={styles.shoppingProgressRow}>

          <Text style={styles.progressText}>
            {completed} of {items.length} completed
          </Text>

          <Text style={styles.progressPercent}>
            {items.length > 0
              ? `${Math.round((completed / items.length) * 100)}%`
              : '0%'}
          </Text>

        </View>

        <View style={styles.progressTrack}>

          <View
            style={[
              styles.progressFill,
              {
                width: `${items.length > 0
                    ? (completed / items.length) * 100
                    : 0
                  }%`,
              },
            ]}
          />

        </View>

        {items.slice(0, 4).map((item, index) => {

          const checked = /^\[x\]/i.test(item);

          return (

            <Pressable
              key={`${note.id}-${index}`}
              onPress={() => toggleShoppingItem(note, index)}
              style={styles.shoppingItem}
            >

              <View
                style={[
                  styles.checkbox,
                  checked && styles.checkboxChecked,
                ]}
              >

                {checked && (
                  <Check size={12} color="#FFFFFF" strokeWidth={3} />
                )}

              </View>

              <Text
                numberOfLines={1}
                style={[
                  styles.shoppingItemText,
                  checked && styles.completedText,
                ]}
              >
                {getPlainItem(item)}
              </Text>

            </Pressable>

          );

        })}

        {items.length > 4 && (

          <Text style={styles.moreItems}>
            +{items.length - 4} more items
          </Text>

        )}

      </View>

    );

  };

  // ---------------------------------------------------
  // RENDER DOCUMENT CARD
  // ---------------------------------------------------

  const renderNote = ({ item }: { item: Note }) => {

    const isShopping = Number(item.is_shopping_list) === 1;

    return (

      <Pressable
        onPress={() => editNote(item)}
        style={({ pressed }) => [
          styles.noteCard,
          pressed && styles.cardPressed,
        ]}
      >

        <View style={styles.noteCardHeader}>

          <View style={styles.noteIdentity}>

            <View style={styles.noteIcon}>

              {isShopping ? (

                <ShoppingCart
                  size={19}
                  color={ACCENT}
                  strokeWidth={2}
                />

              ) : (

                <NotebookPen
                  size={19}
                  color={ACCENT}
                  strokeWidth={2}
                />

              )}

            </View>

            <View style={styles.noteTypeInfo}>

              <Text style={styles.noteType}>
                {isShopping ? 'SHOPPING LIST' : 'PERSONAL NOTE'}
              </Text>

              <Text
                style={styles.noteTitle}
                numberOfLines={1}
              >
                {item.title}
              </Text>

            </View>

          </View>

          <View style={styles.cardActions}>

            <Pressable
              accessibilityLabel="Export as PDF"
              onPress={() => exportPDF('single', item)}
              disabled={exporting}
              hitSlop={8}
              style={styles.cardActionButton}
            >

              <Download size={17} color={ACCENT} />

            </Pressable>

            <Pressable
              accessibilityLabel="Edit document"
              onPress={() => editNote(item)}
              hitSlop={8}
              style={styles.cardActionButton}
            >

              <Pencil size={16} color={ACCENT} />

            </Pressable>

            <Pressable
              accessibilityLabel="Delete document"
              onPress={() => removeNote(item.id)}
              hitSlop={8}
              style={styles.cardActionButton}
            >

              <Trash2 size={17} color={colors.danger} />

            </Pressable>

          </View>

        </View>

        <View style={styles.cardDivider} />

        {isShopping ? (

          renderShoppingContent(item)

        ) : (

          <Text
            numberOfLines={4}
            style={styles.noteContent}
          >
            {item.content || 'No content added yet.'}
          </Text>

        )}

        <View style={styles.cardFooter}>

          <Text style={styles.cardFooterText}>
            {isShopping
              ? `${getShoppingItems(item.content || '').length} items`
              : 'Personal document'}
          </Text>

          <View style={styles.openLabel}>

            <Text style={styles.openLabelText}>
              Open
            </Text>

          </View>

        </View>

      </Pressable>

    );

  };

  // =====================================================
  // UI
  // =====================================================

  return (

    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      <StatusBar
        backgroundColor={BG}
        barStyle="light-content"
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >

        {/* ============================================= */}
        {/* HEADER */}
        {/* ============================================= */}

        <View style={styles.header}>

          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            hitSlop={8}
          >

            <ArrowLeft size={21} color={colors.textPrimary} />

          </Pressable>

          <View style={styles.headerTitleContainer}>

            <Text style={styles.headerTitle}>
              Notes & Lists
            </Text>

            <Text style={styles.headerSubtitle}>
              Your personal workspace
            </Text>

          </View>

          <Pressable
            onPress={() => exportPDF('all')}
            disabled={exporting || filteredNotes.length === 0}
            style={[
              styles.headerExportButton,
              filteredNotes.length === 0 && styles.disabledButton,
            ]}
          >

            {exporting ? (

              <ActivityIndicator color="#FFFFFF" size="small" />

            ) : (

              <FileDown size={19} color="#FFFFFF" />

            )}

          </Pressable>

        </View>

        <FlatList
          data={filteredNotes}
          keyExtractor={item => String(item.id)}
          renderItem={renderNote}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"

          contentContainerStyle={styles.listContent}

          ListHeaderComponent={

            <View>

              {/* ======================================= */}
              {/* INTRO */}
              {/* ======================================= */}

              <View style={styles.heroCard}>

                <View style={styles.heroIcon}>

                  <ClipboardList
                    size={25}
                    color={ACCENT}
                  />

                </View>

                <View style={styles.heroContent}>

                  <Text style={styles.heroTitle}>
                    Stay organized.
                  </Text>

                  <Text style={styles.heroDescription}>
                    Capture ideas, manage your shopping and keep everything in one place.
                  </Text>

                </View>

              </View>

              {/* ======================================= */}
              {/* STATISTICS */}
              {/* ======================================= */}

              <View style={styles.statsRow}>

                <View style={styles.statCard}>

                  <View style={styles.statIcon}>

                    <NotebookPen size={18} color={ACCENT} />

                  </View>

                  <Text style={styles.statNumber}>
                    {totalNotes}
                  </Text>

                  <Text style={styles.statLabel}>
                    Notes
                  </Text>

                </View>

                <View style={styles.statCard}>

                  <View style={styles.statIcon}>

                    <ShoppingCart size={18} color={ACCENT} />

                  </View>

                  <Text style={styles.statNumber}>
                    {totalShopping}
                  </Text>

                  <Text style={styles.statLabel}>
                    Shopping Lists
                  </Text>

                </View>

                <View style={styles.statCard}>

                  <View style={styles.statIcon}>

                    <FileText size={18} color={ACCENT} />

                  </View>

                  <Text style={styles.statNumber}>
                    {notes.length}
                  </Text>

                  <Text style={styles.statLabel}>
                    Total
                  </Text>

                </View>

              </View>

              {/* ======================================= */}
              {/* CREATE BUTTONS */}
              {/* ======================================= */}

              <View style={styles.createSection}>

                <Text style={styles.sectionTitle}>
                  Create New
                </Text>

                <View style={styles.createRow}>

                  <Pressable
                    onPress={() => createNewNote(false)}
                    style={({ pressed }) => [
                      styles.createButton,
                      pressed && styles.cardPressed,
                    ]}
                  >

                    <View style={styles.createIcon}>

                      <Plus size={20} color={ACCENT} />

                    </View>

                    <View style={styles.createTextContainer}>

                      <Text style={styles.createTitle}>
                        New Note
                      </Text>

                      <Text style={styles.createDescription}>
                        Write your ideas
                      </Text>

                    </View>

                  </Pressable>

                  <Pressable
                    onPress={() => createNewNote(true)}
                    style={({ pressed }) => [
                      styles.createButton,
                      pressed && styles.cardPressed,
                    ]}
                  >

                    <View style={styles.createIcon}>

                      <ShoppingCart size={19} color={ACCENT} />

                    </View>

                    <View style={styles.createTextContainer}>

                      <Text style={styles.createTitle}>
                        Shopping List
                      </Text>

                      <Text style={styles.createDescription}>
                        Manage your items
                      </Text>

                    </View>

                  </Pressable>

                </View>

              </View>

              {/* ======================================= */}
              {/* EDITOR */}
              {/* ======================================= */}

              {showEditor && (

                <View style={styles.editorCard}>

                  <View style={styles.editorHeader}>

                    <View style={styles.editorHeading}>

                      <Text style={styles.editorTitle}>
                        {editingId !== null
                          ? 'Edit Document'
                          : 'Create Document'}
                      </Text>

                      <Text style={styles.editorSubtitle}>
                        Add your details below
                      </Text>

                    </View>

                    <Pressable
                      onPress={resetForm}
                      style={styles.closeEditorButton}
                      hitSlop={8}
                    >

                      <X size={18} color={MUTED} />

                    </Pressable>

                  </View>

                  {/* DOCUMENT TYPE */}

                  <View style={styles.typeSelector}>

                    <Pressable
                      onPress={() => setShopping(false)}
                      style={[
                        styles.typeOption,
                        !shopping && styles.typeOptionActive,
                      ]}
                    >

                      <NotebookPen
                        size={16}
                        color={ACCENT}
                      />

                      <Text style={styles.typeOptionText}>
                        Note
                      </Text>

                    </Pressable>

                    <Pressable
                      onPress={() => setShopping(true)}
                      style={[
                        styles.typeOption,
                        shopping && styles.typeOptionActive,
                      ]}
                    >

                      <ShoppingCart
                        size={16}
                        color={ACCENT}
                      />

                      <Text style={styles.typeOptionText}>
                        Shopping List
                      </Text>

                    </Pressable>

                  </View>

                  {/* TITLE */}

                  <Text style={styles.inputLabel}>
                    TITLE
                  </Text>

                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder={
                      shopping
                        ? 'e.g. Weekly Groceries'
                        : 'e.g. My Personal Notes'
                    }
                    placeholderTextColor={MUTED}
                    style={styles.input}
                    maxLength={100}
                    returnKeyType="next"
                  />

                  {/* CONTENT */}

                  <Text style={styles.inputLabel}>
                    {shopping ? 'SHOPPING ITEMS' : 'DESCRIPTION'}
                  </Text>

                  <TextInput
                    value={content}
                    onChangeText={setContent}
                    placeholder={
                      shopping
                        ? 'Milk\nBread\nEggs\nRice\nFruits'
                        : 'Write your thoughts, ideas or important information here...'
                    }
                    placeholderTextColor={MUTED}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.input,
                      styles.contentInput,
                    ]}
                  />

                  {shopping && (

                    <View style={styles.inputHint}>

                      <ListChecks size={15} color={ACCENT} />

                      <Text style={styles.inputHintText}>
                        Add each shopping item on a new line. You can check items after saving.
                      </Text>

                    </View>

                  )}

                  {/* SAVE */}

                  <Pressable
                    onPress={saveNote}
                    disabled={saving}
                    style={({ pressed }) => [
                      styles.saveButton,
                      pressed && styles.savePressed,
                      saving && styles.disabledButton,
                    ]}
                  >

                    {saving ? (

                      <ActivityIndicator color="#FFFFFF" />

                    ) : (

                      <>

                        {editingId !== null ? (

                          <Check size={18} color="#FFFFFF" />

                        ) : (

                          <Plus size={19} color="#FFFFFF" />

                        )}

                        <Text style={styles.saveButtonText}>
                          {editingId !== null
                            ? 'Update Document'
                            : 'Save Document'}
                        </Text>

                      </>

                    )}

                  </Pressable>

                </View>

              )}

              {/* ======================================= */}
              {/* SAVED DOCUMENTS */}
              {/* ======================================= */}

              <View style={styles.savedSection}>

                <View style={styles.savedHeader}>

                  <View>

                    <Text style={styles.sectionTitle}>
                      Your Documents
                    </Text>

                    <Text style={styles.savedSubtitle}>
                      Manage and export your documents
                    </Text>

                  </View>

                  <Pressable
                    onPress={() => exportPDF('all')}
                    disabled={exporting || filteredNotes.length === 0}
                    style={styles.exportTextButton}
                  >

                    <Download size={15} color={ACCENT} />

                    <Text style={styles.exportText}>
                      Export All
                    </Text>

                  </Pressable>

                </View>

                {/* SEARCH */}

                <View style={styles.searchContainer}>

                  <Search size={19} color={MUTED} />

                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search notes and lists..."
                    placeholderTextColor={MUTED}
                    style={styles.searchInput}
                    returnKeyType="search"
                  />

                  {search.length > 0 && (

                    <Pressable onPress={() => setSearch('')}>

                      <X size={17} color={MUTED} />

                    </Pressable>

                  )}

                </View>

                {/* FILTERS */}

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterContainer}
                >

                  {FILTERS.map(item => {

                    const active = filter === item.value;

                    return (

                      <Pressable
                        key={item.value}
                        onPress={() => setFilter(item.value)}
                        style={[
                          styles.filterButton,
                          active && styles.filterButtonActive,
                        ]}
                      >

                        <Text
                          style={[
                            styles.filterText,
                            active && styles.filterTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>

                      </Pressable>

                    );

                  })}

                </ScrollView>

              </View>

            </View>

          }

          ListEmptyComponent={

            loading ? (

              <View style={styles.emptyContainer}>

                <ActivityIndicator
                  size="large"
                  color={ACCENT}
                />

                <Text style={styles.emptyTitle}>
                  Loading documents...
                </Text>

              </View>

            ) : (

              <View style={styles.emptyContainer}>

                <View style={styles.emptyIcon}>

                  {search ? (

                    <Search size={30} color={ACCENT} />

                  ) : filter === 'shopping' ? (

                    <ShoppingCart size={30} color={ACCENT} />

                  ) : (

                    <NotebookPen size={30} color={ACCENT} />

                  )}

                </View>

                <Text style={styles.emptyTitle}>
                  {search
                    ? 'No results found'
                    : 'Nothing here yet'}
                </Text>

                <Text style={styles.emptyDescription}>
                  {search
                    ? 'Try searching with another keyword.'
                    : 'Create your first note or shopping list to get started.'}
                </Text>

              </View>

            )

          }

          ListFooterComponent={

            <View style={styles.footer}>

              <View style={styles.footerIcon}>

                <PackageCheck size={17} color={MUTED} />

              </View>

              <Text style={styles.footerText}>
                PocketManager • Your personal workspace
              </Text>

            </View>

          }

        />

      </KeyboardAvoidingView>

    </SafeAreaView>

  );

}

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: BG,
  },

  keyboardContainer: {
    flex: 1,
  },

  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 19,
    paddingVertical: 13,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitleContainer: {
    flex: 1,
  },

  headerTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },

  headerSubtitle: {
    color: MUTED,
    fontSize: 10,
    marginTop: 3,
  },

  headerExportButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledButton: {
    opacity: 0.45,
  },

  listContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 35,
    flexGrow: 1,
  },

  // HERO

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 19,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 13,
  },

  heroIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: `${ACCENT}16`,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroContent: {
    flex: 1,
  },

  heroTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },

  heroDescription: {
    color: colors.textSecondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  // STATS

  statsRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 15,
  },

  statCard: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
  },

  statIcon: {
    width: 33,
    height: 33,
    borderRadius: 10,
    backgroundColor: `${ACCENT}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },

  statNumber: {
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },

  statLabel: {
    color: MUTED,
    fontSize: 9,
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center',
  },

  // CREATE

  createSection: {
    marginTop: 25,
  },

  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },

  createRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 13,
  },

  createButton: {
    flex: 1,
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 9,
  },

  createIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: `${ACCENT}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  createTextContainer: {
    flex: 1,
  },

  createTitle: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },

  createDescription: {
    color: MUTED,
    fontSize: 9,
    marginTop: 5,
  },

  cardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.985 }],
  },

  // EDITOR

  editorCard: {
    marginTop: 20,
    padding: 16,
    backgroundColor: CARD,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },

  editorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  editorHeading: {
    flex: 1,
  },

  editorTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },

  editorSubtitle: {
    color: MUTED,
    fontSize: 10,
    marginTop: 4,
  },

  closeEditorButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: BG,
    borderWidth: 1,
    borderColor: BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // TYPE SELECTOR

  typeSelector: {
    flexDirection: 'row',
    backgroundColor: BG,
    padding: 4,
    borderRadius: 12,
    marginBottom: 17,
  },

  typeOption: {
    flex: 1,
    minHeight: 39,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    borderRadius: 9,
  },

  typeOptionActive: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },

  typeOptionText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },

  // INPUTS

  inputLabel: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },

  input: {
    backgroundColor: BG,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontSize: 12,
    marginBottom: 15,
  },

  contentInput: {
    minHeight: 125,
    textAlignVertical: 'top',
    lineHeight: 20,
  },

  inputHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: -5,
    marginBottom: 12,
  },

  inputHintText: {
    flex: 1,
    color: MUTED,
    fontSize: 9,
    lineHeight: 15,
  },

  // SAVE

  saveButton: {
    minHeight: 47,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: colors.primary,
    borderRadius: 12,
    marginTop: 3,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  savePressed: {
    opacity: 0.8,
    transform: [{ scale: 0.985 }],
  },

  // SAVED SECTION

  savedSection: {
    marginTop: 28,
  },

  savedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  savedSubtitle: {
    color: MUTED,
    fontSize: 10,
    marginTop: 5,
  },

  exportTextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    padding: 7,
  },

  exportText: {
    color: ACCENT,
    fontSize: 10,
    fontWeight: '800',
  },

  // SEARCH

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: CARD,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 13,
    minHeight: 47,
    marginTop: 17,
  },

  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 11,
    paddingVertical: 9,
  },

  // FILTERS

  filterContainer: {
    gap: 8,
    paddingVertical: 14,
  },

  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },

  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  filterText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },

  filterTextActive: {
    color: '#FFFFFF',
  },

  // DOCUMENT CARD

  noteCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },

  noteCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },

  noteIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },

  noteIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: `${ACCENT}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  noteTypeInfo: {
    flex: 1,
    minWidth: 0,
  },

  noteType: {
    color: ACCENT,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 5,
  },

  noteTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },

  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },

  cardActionButton: {
    width: 31,
    height: 34,
    borderRadius: 9,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardDivider: {
    height: 1,
    backgroundColor: BORDER,
    marginVertical: 13,
  },

  noteContent: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 19,
  },

  // SHOPPING PREVIEW

  shoppingPreview: {
    gap: 10,
  },

  shoppingProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  progressText: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '600',
  },

  progressPercent: {
    color: ACCENT,
    fontSize: 10,
    fontWeight: '800',
  },

  progressTrack: {
    height: 5,
    backgroundColor: BG,
    borderRadius: 5,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: ACCENT,
    borderRadius: 5,
  },

  shoppingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 3,
  },

  checkbox: {
    width: 19,
    height: 19,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxChecked: {
    backgroundColor: ACCENT,
    borderColor: ACCENT,
  },

  shoppingItemText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 11,
  },

  completedText: {
    textDecorationLine: 'line-through',
    color: MUTED,
  },

  moreItems: {
    color: ACCENT,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },

  // CARD FOOTER

  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },

  cardFooterText: {
    color: MUTED,
    fontSize: 9,
  },

  openLabel: {
    backgroundColor: `${ACCENT}15`,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  openLabelText: {
    color: ACCENT,
    fontSize: 9,
    fontWeight: '800',
  },

  // EMPTY STATE

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 38,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: `${ACCENT}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: MUTED,
    fontSize: 10,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 7,
  },

  // FOOTER

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 24,
  },

  footerIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  footerText: {
    color: MUTED,
    fontSize: 9,
  },

});
