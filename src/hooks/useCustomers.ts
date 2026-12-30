import { useState, useEffect } from 'react';
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { CustomerRegistration } from '../types/customer';

const COLLECTION_NAME = 'customers';
const MAX_CUSTOMERS_QUERY = 200;

const VALID_STATUSES: ReadonlyArray<CustomerRegistration['status']> = [
  'new',
  'contacted',
  'confirmed',
  'active',
  'completed',
  'cancelled',
];

function clampString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function useCustomers(enabled = false) {
  const [customers, setCustomers] = useState<CustomerRegistration[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only subscribe to customer records while an admin session is active
    if (!enabled) {
      setCustomers([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const q = query(
        collection(db, COLLECTION_NAME),
        orderBy('createdAtTimestamp', 'desc'),
        limit(MAX_CUSTOMERS_QUERY)
      );
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const loaded: CustomerRegistration[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as CustomerRegistration;
            loaded.push({
              ...data,
              id: docSnap.id,
            });
          });
          setCustomers(loaded);
          setLoading(false);
          setError(null);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, COLLECTION_NAME);
          } catch {
            // Structured context already logged
          }
          setError(err.message);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to initialize Firestore';
      try {
        handleFirestoreError(err, OperationType.LIST, COLLECTION_NAME);
      } catch {
        // Structured context already logged
      }
      setError(message);
      setLoading(false);
    }
  }, [enabled]);

  const addCustomer = async (
    data: Omit<CustomerRegistration, 'id' | 'createdAt' | 'createdAtTimestamp' | 'status'>
  ) => {
    const id = `cust_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date();

    const name = clampString(data.name, 120);
    const fullInternationalPhone = clampString(data.fullInternationalPhone, 32);
    if (!name || fullInternationalPhone.length < 5) {
      return { success: false, error: 'Please provide a valid name and phone number.' };
    }

    const customerObj = {
      id,
      name,
      countryCode: clampString(data.countryCode, 10) || 'EG',
      countryDialCode: clampString(data.countryDialCode, 10) || '+20',
      countryName: clampString(data.countryName, 100) || 'Egypt',
      rawPhoneNumber: clampString(data.rawPhoneNumber, 40) || fullInternationalPhone,
      fullInternationalPhone,
      email: clampString(data.email, 254),
      selectedPlanId: clampString(data.selectedPlanId, 128) || 'default',
      selectedPlanName: clampString(data.selectedPlanName, 200) || 'Coaching Plan',
      selectedPlanDuration: clampString(data.selectedPlanDuration, 120) || '1 Month',
      selectedPlanPrice: clampString(data.selectedPlanPrice, 120) || '-',
      fitnessGoal: clampString(data.fitnessGoal, 200),
      trainingExperience: clampString(data.trainingExperience, 200),
      notes: clampString(data.notes, 2000),
      status: 'new' as const,
      createdAt: now.toISOString(),
      createdAtTimestamp: now.getTime(),
    };

    try {
      await setDoc(doc(db, COLLECTION_NAME, id), {
        ...customerObj,
        _serverTimestamp: serverTimestamp(),
      });
      return { success: true, id };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save customer';
      try {
        handleFirestoreError(err, OperationType.CREATE, `${COLLECTION_NAME}/${id}`);
      } catch {
        // Structured context already logged
      }
      return { success: false, error: message };
    }
  };

  const updateCustomerStatus = async (customerId: string, status: CustomerRegistration['status']) => {
    if (!VALID_STATUSES.includes(status)) {
      return { success: false, error: 'Invalid customer status.' };
    }
    try {
      const customerRef = doc(db, COLLECTION_NAME, customerId);
      await updateDoc(customerRef, { status });
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update customer status';
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${COLLECTION_NAME}/${customerId}`);
      } catch {
        // Structured context already logged
      }
      return { success: false, error: message };
    }
  };

  const deleteCustomer = async (customerId: string) => {
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, customerId));
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete customer';
      try {
        handleFirestoreError(err, OperationType.DELETE, `${COLLECTION_NAME}/${customerId}`);
      } catch {
        // Structured context already logged
      }
      return { success: false, error: message };
    }
  };

  const newCustomersCount = customers.filter((c) => c.status === 'new').length;

  return {
    customers,
    loading,
    error,
    addCustomer,
    updateCustomerStatus,
    deleteCustomer,
    newCustomersCount,
  };
}
