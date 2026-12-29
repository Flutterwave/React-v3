/**
 * @jest-environment jsdom
 */
import useFlutterwave from '../src/useFW';
import { FlutterwaveConfig } from '../src/types';

const config: FlutterwaveConfig = {
  public_key: 'test-public-key',
  tx_ref: 'test-ref',
  amount: 10,
  currency: 'NGN',
  payment_options: 'card',
  customer: {
    email: 'user@example.com',
    phone_number: '0000000000',
    name: 'Test User',
  },
  customizations: {
    title: 'My store',
    description: 'Payment',
    logo: '',
  },
  retry: { maxAttempt: 2, interval: 1 },
};

const win = window as any;
let logSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  delete win.FlutterwaveCheckout;
  document.body.innerHTML = '';
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
  jest.useRealTimers();
});

const currentScript = () => {
  const script = document.body.querySelector('script');
  if (!script) throw new Error('Expected the checkout script to be loading');
  return script;
};

test('allows another checkout attempt with retries after the script fails to load', async () => {
  const handlePayment = useFlutterwave(config);
  const args = { callback: jest.fn(), onClose: jest.fn() };

  const first = handlePayment(args);
  const firstResult = expect(first).rejects.toThrow(
    'Failed to load payment modal'
  );
  currentScript().dispatchEvent(new Event('error'));
  jest.advanceTimersByTime(1000);
  currentScript().dispatchEvent(new Event('error'));
  await firstResult;

  const second = handlePayment(args);
  const checkout = jest.fn();

  // The new user action gets its own set of download attempts.
  expect(document.body.querySelector('script')).not.toBeNull();
  currentScript().dispatchEvent(new Event('error'));
  jest.advanceTimersByTime(1000);

  win.FlutterwaveCheckout = checkout;
  currentScript().dispatchEvent(new Event('load'));
  await second;

  expect(checkout).toHaveBeenCalledTimes(1);
});
