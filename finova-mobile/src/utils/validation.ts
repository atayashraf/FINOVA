import * as yup from 'yup';

export const loginSchema = yup.object().shape({
  email: yup
    .string()
    .email('Please enter a valid email')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

export const registerSchema = yup.object().shape({
  name: yup
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must not exceed 50 characters')
    .required('Name is required'),
  email: yup
    .string()
    .email('Please enter a valid email')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password'),
});

export const transactionSchema = yup.object().shape({
  type: yup
    .string()
    .oneOf(['income', 'expense'], 'Type must be income or expense')
    .required('Transaction type is required'),
  amount: yup
    .number()
    .positive('Amount must be greater than 0')
    .required('Amount is required')
    .typeError('Amount must be a number'),
  category: yup.string().required('Category is required'),
  note: yup
    .string()
    .max(200, 'Note must not exceed 200 characters')
    .optional(),
});
