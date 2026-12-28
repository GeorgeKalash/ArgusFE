import * as yup from 'yup'

const RESERVED_WORDS = ['if', 'and', 'or', 'not', 'min', 'max', 'round', 'floor', 'ceiling', 'abs']

export const isNonReservedIdentifier = value =>
  /^[A-Za-z][A-Za-z0-9_]*$/.test(value ?? '') && !RESERVED_WORDS.includes(value.toLowerCase())

export const nonReservedIdentifierSchema = yup
  .string()
  .nullable()
  .test(
    'nonReservedIdentifier',
    'Start with an English letter, use only letters, digits or _, and avoid function names',
    value => !value || isNonReservedIdentifier(value) 
  )