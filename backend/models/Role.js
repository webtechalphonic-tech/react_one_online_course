const mongoose = require('mongoose');

const permissionSetSchema = new mongoose.Schema(
  {
    view: { type: Boolean, default: true },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
    publish: { type: Boolean, default: false },
    export: { type: Boolean, default: false },
  },
  { _id: false }
);

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: { type: String, default: '' },
    isSystem: { type: Boolean, default: false },
    permissions: {
      dashboard: { type: permissionSetSchema, default: () => ({ view: true }) },
      cms: { type: permissionSetSchema, default: () => ({}) },
      appearance: { type: permissionSetSchema, default: () => ({}) },
      courses: { type: permissionSetSchema, default: () => ({}) },
      media: { type: permissionSetSchema, default: () => ({}) },
      seo: { type: permissionSetSchema, default: () => ({}) },
      coupons: { type: permissionSetSchema, default: () => ({}) },
      students: { type: permissionSetSchema, default: () => ({}) },
      orders: { type: permissionSetSchema, default: () => ({}) },
      enquiries: { type: permissionSetSchema, default: () => ({}) },
      blogs: { type: permissionSetSchema, default: () => ({}) },
      emails: { type: permissionSetSchema, default: () => ({}) },
      settings: { type: permissionSetSchema, default: () => ({}) },
      users: { type: permissionSetSchema, default: () => ({}) },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Role', roleSchema);
