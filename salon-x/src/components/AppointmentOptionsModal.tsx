import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { format } from 'date-fns';
import { colors } from '../theme';
import { wp, hp, ms } from '../utils/responsive';
import type { Appointment } from './CalendarMiddleSection';

interface AppointmentOptionsModalProps {
  visible: boolean;
  appointment: Appointment | null;
  onClose: () => void;
  onEdit?: (apt: Appointment) => void;
  onReschedule?: (apt: Appointment) => void;
  onCancel?: (apt: Appointment) => void;
}

export function AppointmentOptionsModal({
  visible,
  appointment,
  onClose,
  onEdit,
  onReschedule,
  onCancel,
}: AppointmentOptionsModalProps) {
  if (!appointment) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
          <View style={styles.dimBackdrop} />
        </Pressable>
        <View style={styles.modalCenter} pointerEvents="box-none">
          <View style={styles.cardWrapper}>
            <View style={styles.glassCard}>
              <View style={styles.cardInner}>
              <Text style={styles.title}>Appointment Options</Text>
              <Text style={styles.subtitle}>
                {appointment.clientName} • {format(appointment.startTime, 'h:mm a')} – {format(appointment.endTime, 'h:mm a')}
              </Text>
              <View style={styles.options}>
                {onEdit && (
                  <Pressable
                    onPress={() => onEdit(appointment)}
                    style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                  >
                    <Text style={styles.optionText}>Modify appointment</Text>
                  </Pressable>
                )}
                {onReschedule && (
                  <Pressable
                    onPress={() => onReschedule(appointment)}
                    style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                  >
                    <Text style={styles.optionText}>Reschedule appointment</Text>
                  </Pressable>
                )}
                {onCancel && (
                  <Pressable
                    onPress={() => onCancel(appointment)}
                    style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                  >
                    <Text style={[styles.optionText, styles.optionTextRed]}>Cancel appointment</Text>
                  </Pressable>
                )}
              </View>
              <Pressable onPress={onClose} style={({ pressed }) => [styles.closeButton, pressed && styles.optionPressed]}>
                <Text style={styles.closeButtonText}>Close</Text>
              </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  dimBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(82, 79, 79, 0.58)',
  },
  modalCenter: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardWrapper: { width: '85%', maxWidth: wp(85) },
  glassCard: {
    borderRadius: ms(20),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(20, 22, 28, 0.98)',
    elevation: 0,
    shadowOpacity: 0,
  },
  cardInner: { padding: wp(6), gap: hp(2) },
  title: {
    fontSize: RFValue(20),
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: RFValue(14),
    color: colors.text.secondary,
    textAlign: 'center',
  },
  options: { gap: hp(1) },
  option: {
    paddingVertical: hp(1.8),
    borderRadius: ms(12),
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  optionPressed: { opacity: 0.8 },
  optionText: { fontSize: RFValue(15), fontWeight: '600', color: colors.text.primary },
  optionTextRed: { color: '#ff6b6b' },
  closeButton: {
    paddingVertical: hp(1.5),
    alignItems: 'center',
  },
  closeButtonText: { fontSize: RFValue(14), color: colors.text.secondary },
});
