import { db } from './database';
import type { TransferType } from './database';

export interface CashFlowByService {
  [serviceName: string]: {
    deposits: number;
    withdrawals: number;
    fees: number;
    net: number;
  };
}

export interface CashFlowSummary {
  operatingIn: number;
  operatingOut: number;
  investing: number;
  financing: number;
  netCashChange: number;
  flowByService: CashFlowByService;
  openingBalance: number;
  closingBalance: number;
}

// Service mapping for display names
const SERVICE_NAMES: Record<TransferType | string, string> = {
  zelle: '💵 Zelle',
  moncash: '📱 MonCash',
  natcash: '📱 NatCash',
  cam_transfert: '🏦 Cam Transfert',
  western_union: '💳 Western Union',
  moneygram: '💳 MoneyGram',
  autre: '🔧 Autre Service',
};

/**
 * Calculate cash flow for a given period using the Direct Method
 * @param startDate ISO date string (e.g., "2026-01-01")
 * @param endDate ISO date string (e.g., "2026-01-28")
 */
export const getCashFlowStatus = async (startDate: string, endDate: string): Promise<CashFlowSummary> => {
  try {
    // Fetch all operations within the period
    const operations = await db.operations
      .where('operation_date')
      .between(startDate, endDate + 'T23:59:59')
      .toArray();

    const flowByService: CashFlowByService = {};
    let operatingIn = 0;
    let operatingOut = 0;

    // Initialize service flow tracking
    const services: TransferType[] = ['zelle', 'moncash', 'natcash', 'cam_transfert', 'western_union', 'moneygram', 'autre'];
    services.forEach(service => {
      flowByService[service] = {
        deposits: 0,
        withdrawals: 0,
        fees: 0,
        net: 0,
      };
    });

    // Process each operation
    operations.forEach(op => {
      const amount = op.amount_gourdes || 0;
      const fees = op.fees || 0;
      const serviceName = op.service_name || 'autre';

      // Initialize service if not exists
      if (!flowByService[serviceName]) {
        flowByService[serviceName] = {
          deposits: 0,
          withdrawals: 0,
          fees: 0,
          net: 0,
        };
      }

      // Categorize by operation type (Operating Activities)
      if (op.operation_type === 'deposit') {
        flowByService[serviceName].deposits += amount;
        operatingIn += amount;
      } else if (op.operation_type === 'withdrawal') {
        flowByService[serviceName].withdrawals += amount;
        operatingOut += amount;
      } else if (op.operation_type === 'transfer') {
        // Transfers are internal movements (net effect depends on direction)
        flowByService[serviceName].deposits += amount;
        operatingIn += amount;
      }

      // Add fees to the service
      flowByService[serviceName].fees += fees;
      operatingOut += fees;
    });

    // Calculate net per service
    Object.keys(flowByService).forEach(service => {
      const flow = flowByService[service];
      flow.net = flow.deposits - flow.withdrawals - flow.fees;
    });

    // Get opening cash balance (first operation or 0)
    const firstOp = await db.operations
      .where('operation_date')
      .below(startDate)
      .reverse()
      .first();
    const openingBalance = firstOp?.cash_after ?? 0;

    // Get closing balance
    const lastOp = await db.operations
      .where('operation_date')
      .belowOrEqual(endDate + 'T23:59:59')
      .reverse()
      .first();
    const closingBalance = lastOp?.cash_after ?? openingBalance;

    const netCashChange = operatingIn - operatingOut;

    return {
      operatingIn,
      operatingOut,
      investing: 0, // TODO: Implement when fixed assets are tracked
      financing: 0, // TODO: Implement when loans/capital are tracked
      netCashChange,
      flowByService,
      openingBalance,
      closingBalance,
    };
  } catch (err) {
    console.error('getCashFlowStatus error:', err);
    return {
      operatingIn: 0,
      operatingOut: 0,
      investing: 0,
      financing: 0,
      netCashChange: 0,
      flowByService: {},
      openingBalance: 0,
      closingBalance: 0,
    };
  }
};

/**
 * Get display name for a service
 */
export const getServiceDisplayName = (serviceName: string): string => {
  return SERVICE_NAMES[serviceName] || `📦 ${serviceName}`;
};
