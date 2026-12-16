import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Send,
  CheckCircle2,
  Lock,
  Sparkles,
  User,
  Phone,
  Mail,
  BookOpen,
  MessageSquare,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { SpotlightCard } from './ui/AnimatedPrimitives';

const enquirySchema = z.object({
  name: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Please enter a valid email address'),
  phone: z
    .string()
    .min(8, 'Please enter a valid phone number')
    .max(16, 'Phone number is too long'),
  selectedCourseTitle: z.string().min(1, 'Please select a course'),
  selectedCourseId: z.string().optional(),
  message: z.string().min(10, 'Please share a brief question or message (at least 10 characters)'),
});

export default function EnquiryForm({
  lockedCourse = null,
  heading = 'Have a Question About This Course?',
  subheading = 'Speak directly with an academic advisor about syllabus depth, projects, or career outcomes.',
  compact = false,
}) {
  const toast = useToast();
  const { user } = useAuth();
  const [coursesList, setCoursesList] = useState([]);
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      selectedCourseTitle: lockedCourse?.title || '',
      selectedCourseId: lockedCourse?._id || '',
      message: '',
    },
  });

  useEffect(() => {
    if (lockedCourse) {
      setValue('selectedCourseTitle', lockedCourse.title);
      setValue('selectedCourseId', lockedCourse._id || '');
    }
  }, [lockedCourse, setValue]);

  useEffect(() => {
    if (user) {
      setValue('name', user.name || '');
      setValue('email', user.email || '');
      if (user.phone) setValue('phone', user.phone);
    }
  }, [user, setValue]);

  useEffect(() => {
    if (lockedCourse) return;
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/courses?limit=50');
        if (active && data?.data?.courses) {
          setCoursesList(data.data.courses);
        }
      } catch {
        // graceful fallback
      }
    })();
    return () => {
      active = false;
    };
  }, [lockedCourse]);

  const onSubmit = async (values) => {
    try {
      const matchedCourse = !lockedCourse
        ? coursesList.find((c) => c.title === values.selectedCourseTitle)
        : lockedCourse;

      const payload = {
        name: values.name,
        email: values.email,
        phone: values.phone,
        courseId: matchedCourse?._id || values.selectedCourseId || undefined,
        courseName: lockedCourse ? lockedCourse.title : values.selectedCourseTitle,
        message: values.message,
        source: lockedCourse ? 'course_page' : 'global_enquiry',
      };

      const { data } = await api.post('/enquiries', payload);
      setSubmittedEnquiry(data.data);
      toast.success('Enquiry submitted! Check your email for confirmation.');
      reset({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        selectedCourseTitle: lockedCourse?.title || '',
        selectedCourseId: lockedCourse?._id || '',
        message: '',
      });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to submit enquiry');
    }
  };

  if (submittedEnquiry) {
    return (
      <div className="card-premium p-7 sm:p-9 border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40">
        <div className="w-13 h-13 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-md shadow-emerald-500/20 p-3 w-fit">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="text-xl sm:text-2xl font-extrabold text-dark mb-1.5">
          Enquiry Received Successfully!
        </h3>
        <p className="text-sm text-slate-600 mb-5 leading-relaxed">
          Thank you for reaching out. Our academic counselor will respond shortly, and a confirmation email has been dispatched to your inbox.
        </p>
        <div className="p-4 rounded-2xl bg-white border border-emerald-100 text-xs space-y-2 mb-5 shadow-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Reference ID:</span>
            <span className="font-mono font-extrabold text-primary">
              {submittedEnquiry.enquiryId}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Selected Track:</span>
            <span className="font-semibold text-dark">{submittedEnquiry.courseName}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSubmittedEnquiry(null)}
          className="text-xs font-bold text-primary hover:underline"
        >
          Send another question →
        </button>
      </div>
    );
  }

  return (
    <SpotlightCard className={compact ? 'p-6' : 'p-6 sm:p-9'}>
      <div className="mb-6">
        <span className="section-eyebrow mb-3">
          <Sparkles className="w-3.5 h-3.5" /> Free Academic Guidance
        </span>
        <h3 className="text-xl sm:text-2xl font-extrabold text-dark tracking-tight">{heading}</h3>
        {subheading && <p className="text-slate-500 text-sm mt-1.5 leading-relaxed">{subheading}</p>}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-premium">Full Name *</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Aarav Sharma"
                {...register('name')}
                className="input-premium pl-10"
              />
            </div>
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label-premium">Phone Number *</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                placeholder="+91 98765 43210"
                {...register('phone')}
                className="input-premium pl-10"
              />
            </div>
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>}
          </div>
        </div>

        <div>
          <label className="label-premium">Email Address *</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              placeholder="aarav@example.com"
              {...register('email')}
              className="input-premium pl-10"
            />
          </div>
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label className="label-premium">Selected Course *</label>
          {lockedCourse ? (
            <div className="relative">
              <BookOpen className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                readOnly
                {...register('selectedCourseTitle')}
                className="input-premium pl-10 bg-primary/6 border-primary/25 font-semibold text-primary pr-10 cursor-not-allowed"
              />
              <Lock className="w-4 h-4 text-primary/60 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          ) : (
            <select {...register('selectedCourseTitle')} className="input-premium">
              <option value="">-- Choose an Interested Course --</option>
              {coursesList.map((c) => (
                <option key={c._id} value={c.title}>
                  {c.title}
                </option>
              ))}
              <option value="General Career Counseling">General Career Counseling</option>
            </select>
          )}
          {errors.selectedCourseTitle && (
            <p className="text-xs text-red-500 mt-1">{errors.selectedCourseTitle.message}</p>
          )}
        </div>

        <div>
          <label className="label-premium flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-primary" /> Your Message / Question *
          </label>
          <textarea
            rows={compact ? 3 : 4}
            placeholder="Ask about prerequisites, batch schedule, EMI/coupons, or project portfolio..."
            {...register('message')}
            className="input-premium resize-none"
          />
          {errors.message && <p className="text-xs text-red-500 mt-1">{errors.message.message}</p>}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5">
          <span>{isSubmitting ? 'Submitting Enquiry...' : 'Submit Course Enquiry'}</span>
          <Send className="w-4 h-4" />
        </button>
      </form>
    </SpotlightCard>
  );
}
