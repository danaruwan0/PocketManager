
import React, { useCallback, useMemo, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Modal,
  ScrollView,
  StatusBar,
} from 'react-native';

import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { useFocusEffect } from '@react-navigation/native';

import {
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  X,
  CalendarDays,
  Wallet,
  CreditCard,
} from 'lucide-react-native';

import {
  getAllTransactions,
  Transaction,
  TransactionType,
} from '../../database/repositories/transactionRepository';

import colors from '../../theme/colors';

type FilterType = 'all' | TransactionType;

interface TransactionWithBalance extends Transaction {
  balanceBefore: number;
  balanceAfter: number;
}

export default function Transactions() {
  const insets = useSafeAreaInsets();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(true);

  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionWithBalance | null>(null);

  // Load transactions
  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getAllTransactions();

      setTransactions(data);
    } catch (error) {
      console.error('Transaction loading error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions]),
  );

  // Currency formatter
  const formatMoney = (amount: number) => {
    return `Rs. ${Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatSignedMoney = (amount: number) => {
    return `${amount < 0 ? '-' : ''}${formatMoney(amount)}`;
  };

  // Calculate running balance
  const balanceData = useMemo(() => {
    const chronological = [...transactions].sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);

      if (dateCompare !== 0) {
        return dateCompare;
      }

      return a.id - b.id;
    });

    let runningBalance = 0;

    const balanceMap = new Map<number, TransactionWithBalance>();

    chronological.forEach(item => {
      const balanceBefore = runningBalance;

      if (item.type === 'income') {
        runningBalance += item.amount;
      } else {
        runningBalance -= item.amount;
      }

      balanceMap.set(item.id, {
        ...item,
        balanceBefore,
        balanceAfter: runningBalance,
      });
    });

    return {
      items: transactions.map(
        item => balanceMap.get(item.id)!,
      ),
      currentBalance: runningBalance,
    };
  }, [transactions]);

  // Filter transactions
  const filteredTransactions = balanceData.items.filter(item => {
    return filter === 'all' || item.type === filter;
  });

  // Summary
  const totalIncome = transactions
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpense = transactions
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  // Transaction list item
  const renderItem = ({
    item,
  }: {
    item: TransactionWithBalance;
  }) => {
    const isIncome = item.type === 'income';

    return (
      <Pressable
        onPress={() => setSelectedTransaction(item)}
        style={({ pressed }) => [
          styles.transactionCard,
          pressed && styles.pressedCard,
        ]}
      >
        <View
          style={[
            styles.transactionIcon,
            {
              backgroundColor: isIncome
                ? '#16372D'
                : '#3A2028',
            },
          ]}
        >
          {isIncome ? (
            <ArrowDownLeft size={21} color={colors.success} />
          ) : (
            <ArrowUpRight size={21} color={colors.danger} />
          )}
        </View>

        <View style={styles.transactionDetails}>
          <Text
            style={styles.transactionTitle}
            numberOfLines={1}
          >
            {item.title}
          </Text>

          <Text style={styles.transactionDate}>
            {item.date} · {isIncome ? 'Income' : 'Expense'}
          </Text>

          <Text style={styles.runningBalance}>
            Balance: {formatMoney(item.balanceAfter)}
          </Text>
        </View>

        <View style={styles.amountContainer}>
          <Text
            style={[
              styles.transactionAmount,
              {
                color: isIncome
                  ? colors.success
                  : colors.danger,
              },
            ]}
          >
            {isIncome ? '+' : '-'} {formatMoney(item.amount)}
          </Text>

          <Text style={styles.tapHint}>
            View details
          </Text>
        </View>
      </Pressable>
    );
  };

  // Transaction details bottom sheet
  const renderDetailsModal = () => {
    if (!selectedTransaction) return null;

    const item = selectedTransaction;
    const isIncome = item.type === 'income';

    return (
      <Modal
        visible={true}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setSelectedTransaction(null)}
      >
        <StatusBar
          backgroundColor="transparent"
          barStyle="light-content"
        />

        <View style={styles.modalOverlay}>
          {/* Background */}
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setSelectedTransaction(null)}
          />

          {/* Bottom sheet */}
          <View
            style={[
              styles.bottomSheet,
              {
                paddingBottom: Math.max(insets.bottom, 12),
                maxHeight: '92%',
              },
            ]}
          >
            {/* Handle */}
            <View style={styles.sheetHandle} />

            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Transaction Details
              </Text>

              <Pressable
                onPress={() => setSelectedTransaction(null)}
                style={styles.closeButton}
                hitSlop={8}
              >
                <X size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            {/* Scrollable content */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={styles.modalScrollContent}
            >
              {/* Main transaction information */}
              <View style={styles.transactionHero}>
                <View
                  style={[
                    styles.heroIcon,
                    {
                      backgroundColor: isIncome
                        ? '#16372D'
                        : '#3A2028',
                    },
                  ]}
                >
                  {isIncome ? (
                    <ArrowDownLeft
                      size={32}
                      color={colors.success}
                      strokeWidth={2.5}
                    />
                  ) : (
                    <ArrowUpRight
                      size={32}
                      color={colors.danger}
                      strokeWidth={2.5}
                    />
                  )}
                </View>

                <Text style={styles.heroType}>
                  {isIncome ? 'Money Received' : 'Money Spent'}
                </Text>

                <Text
                  style={[
                    styles.heroAmount,
                    {
                      color: isIncome
                        ? colors.success
                        : colors.danger,
                    },
                  ]}
                >
                  {isIncome ? '+' : '-'} {formatMoney(item.amount)}
                </Text>

                <Text style={styles.heroDescription}>
                  {item.title}
                </Text>
              </View>

              {/* Running Balance */}
              <View style={styles.balanceCard}>
                <View style={styles.balanceHeader}>
                  <View style={styles.balanceIcon}>
                    <Wallet
                      size={21}
                      color={colors.primaryLight}
                    />
                  </View>

                  <Text style={styles.balanceTitle}>
                    Running Balance
                  </Text>
                </View>

                <View style={styles.balanceRow}>
                  <Text style={styles.balanceLabel}>
                    Balance Before
                  </Text>

                  <Text style={styles.balanceValue}>
                    {formatSignedMoney(item.balanceBefore)}
                  </Text>
                </View>

                <View style={styles.balanceRow}>
                  <Text style={styles.balanceLabel}>
                    {isIncome
                      ? 'Income Added'
                      : 'Expense Deducted'}
                  </Text>

                  <Text
                    style={[
                      styles.balanceValue,
                      {
                        color: isIncome
                          ? colors.success
                          : colors.danger,
                      },
                    ]}
                  >
                    {isIncome ? '+' : '-'} {formatMoney(item.amount)}
                  </Text>
                </View>

                <View style={styles.balanceDivider} />

                <Text style={styles.afterLabel}>
                  BALANCE AFTER TRANSACTION
                </Text>

                <Text style={styles.afterBalance}>
                  {formatSignedMoney(item.balanceAfter)}
                </Text>

                <View style={styles.balanceStatus}>
                  <View style={styles.statusDot} />

                  <Text style={styles.statusText}>
                    Balance calculated successfully
                  </Text>
                </View>
              </View>

              {/* Transaction information */}
              <View style={styles.informationSection}>
                <Text style={styles.informationTitle}>
                  Transaction Information
                </Text>

                <View style={styles.informationRow}>
                  <CalendarDays
                    size={19}
                    color={colors.textMuted}
                  />

                  <Text style={styles.informationLabel}>
                    Date
                  </Text>

                  <Text style={styles.informationValue}>
                    {item.date}
                  </Text>
                </View>

                <View style={styles.informationRow}>
                  <ReceiptText
                    size={19}
                    color={colors.textMuted}
                  />

                  <Text style={styles.informationLabel}>
                    Category
                  </Text>

                  <Text style={styles.informationValue}>
                    {item.category_name || 'Uncategorized'}
                  </Text>
                </View>

                <View style={styles.informationRow}>
                  <CreditCard
                    size={19}
                    color={colors.textMuted}
                  />

                  <Text style={styles.informationLabel}>
                    Payment Method
                  </Text>

                  <Text style={styles.informationValue}>
                    {item.payment_method || 'Cash'}
                  </Text>
                </View>

                <View style={styles.informationRow}>
                  {isIncome ? (
                    <ArrowDownLeft
                      size={19}
                      color={colors.textMuted}
                    />
                  ) : (
                    <ArrowUpRight
                      size={19}
                      color={colors.textMuted}
                    />
                  )}

                  <Text style={styles.informationLabel}>
                    Type
                  </Text>

                  <Text
                    style={[
                      styles.informationValue,
                      {
                        color: isIncome
                          ? colors.success
                          : colors.danger,
                      },
                    ]}
                  >
                    {isIncome ? 'Income' : 'Expense'}
                  </Text>
                </View>

                {!!item.note && (
                  <View style={styles.noteCard}>
                    <Text style={styles.noteTitle}>
                      Note
                    </Text>

                    <Text style={styles.noteText}>
                      {item.note}
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            {/* Fixed bottom button */}
            <Pressable
              onPress={() => setSelectedTransaction(null)}
              style={({ pressed }) => [
                styles.closeDetailsButton,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={styles.closeDetailsText}>
                Close Details
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>
          Transactions
        </Text>

        <Text style={styles.subtitle}>
          Manage your money movements
        </Text>
      </View>

      {/* Current Balance */}
      <View style={styles.currentBalanceCard}>
        <View style={styles.currentBalanceHeader}>
          <Wallet size={19} color={colors.primaryLight} />

          <Text style={styles.currentBalanceLabel}>
            Current Balance
          </Text>
        </View>

        <Text style={styles.currentBalanceAmount}>
          {formatSignedMoney(balanceData.currentBalance)}
        </Text>

        <Text style={styles.currentBalanceHint}>
          Based on all recorded transactions
        </Text>
      </View>

      {/* Income and Expense summary */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            Total Income
          </Text>

          <Text
            style={[
              styles.summaryAmount,
              { color: colors.success },
            ]}
          >
            {formatMoney(totalIncome)}
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            Total Expenses
          </Text>

          <Text
            style={[
              styles.summaryAmount,
              { color: colors.danger },
            ]}
          >
            {formatMoney(totalExpense)}
          </Text>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        {(['all', 'income', 'expense'] as FilterType[]).map(
          item => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.filterButton,
                filter === item && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.activeFilterText,
                ]}
              >
                {item === 'all'
                  ? 'All'
                  : item === 'income'
                    ? 'Income'
                    : 'Expenses'}
              </Text>
            </Pressable>
          ),
        )}
      </View>

      {/* Transaction list */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={filteredTransactions}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onRefresh={loadTransactions}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <ReceiptText
                size={42}
                color={colors.textMuted}
              />

              <Text style={styles.emptyTitle}>
                No transactions found
              </Text>

              <Text style={styles.emptyText}>
                Your transactions will appear here.
              </Text>
            </View>
          }
        />
      )}

      {renderDetailsModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },

  header: {
    marginTop: 12,
    marginBottom: 18,
  },

  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.textPrimary,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 5,
  },

  // Current balance

  currentBalanceCard: {
    backgroundColor: colors.surface,
    padding: 17,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 13,
  },

  currentBalanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  currentBalanceLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },

  currentBalanceAmount: {
    color: colors.textPrimary,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 11,
  },

  currentBalanceHint: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 5,
  },

  // Summary

  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },

  summaryLabel: {
    color: colors.textSecondary,
    fontSize: 11,
  },

  summaryAmount: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 9,
  },

  // Filters

  filters: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 17,
  },

  filterButton: {
    paddingHorizontal: 19,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },

  activeFilter: {
    backgroundColor: colors.primary,
  },

  filterText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },

  activeFilterText: {
    color: colors.white,
  },

  // Transaction list

  listContent: {
    paddingBottom: 25,
    flexGrow: 1,
  },

  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 13,
    borderRadius: 15,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: colors.border,
  },

  pressedCard: {
    opacity: 0.75,
  },

  transactionIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  transactionDetails: {
    flex: 1,
    marginLeft: 12,
  },

  transactionTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },

  transactionDate: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 5,
  },

  runningBalance: {
    color: colors.primaryLight,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 5,
  },

  amountContainer: {
    alignItems: 'flex-end',
    marginLeft: 5,
  },

  transactionAmount: {
    fontSize: 11,
    fontWeight: '800',
  },

  tapHint: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 6,
  },

  loader: {
    marginTop: 60,
  },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },

  emptyTitle: {
    color: colors.textPrimary,
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 15,
  },

  emptyText: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 7,
  },

  // Modal

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.68)',
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },

  bottomSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },

  sheetHandle: {
    width: 48,
    height: 5,
    backgroundColor: '#334155',
    borderRadius: 5,
    alignSelf: 'center',
    marginBottom: 16,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  modalTitle: {
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },

  closeButton: {
    width: 42,
    height: 42,
    backgroundColor: colors.surface,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalScrollContent: {
    paddingBottom: 12,
  },

  // Transaction hero

  transactionHero: {
    alignItems: 'center',
    paddingTop: 23,
    paddingBottom: 23,
  },

  heroIcon: {
    width: 76,
    height: 76,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroType: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 19,
  },

  heroAmount: {
    fontSize: 29,
    fontWeight: '900',
    marginTop: 9,
  },

  heroDescription: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 9,
    textAlign: 'center',
  },

  // Balance card

  balanceCard: {
    backgroundColor: colors.surface,
    padding: 17,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },

  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 10,
  },

  balanceIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#1E3558',
    alignItems: 'center',
    justifyContent: 'center',
  },

  balanceTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },

  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 19,
  },

  balanceLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },

  balanceValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },

  balanceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 3,
  },

  afterLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 18,
  },

  afterBalance: {
    color: colors.textPrimary,
    fontSize: 27,
    fontWeight: '900',
    marginTop: 9,
  },

  balanceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 19,
  },

  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.success,
  },

  statusText: {
    color: colors.textSecondary,
    fontSize: 11,
  },

  // Information

  informationSection: {
    marginTop: 25,
  },

  informationTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 19,
  },

  informationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 11,
  },

  informationLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    flex: 1,
  },

  informationValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
    flexShrink: 1,
  },

  noteCard: {
    backgroundColor: colors.surface,
    borderRadius: 13,
    padding: 14,
    marginTop: 3,
  },

  noteTitle: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 7,
  },

  noteText: {
    color: colors.textPrimary,
    fontSize: 12,
    lineHeight: 19,
  },

  // Fixed close button

  closeDetailsButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 50,
  },

  closeDetailsText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
