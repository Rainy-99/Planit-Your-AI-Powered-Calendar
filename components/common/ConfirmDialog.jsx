// components/common/ConfirmDialog.jsx
import React from 'react';
import { useTheme, Dialog, Portal, Button, Paragraph } from 'react-native-paper';

export default function ConfirmDialog({ visible, title, message, onConfirm, onCancel }) {
  const theme = useTheme();
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel} style={{ borderRadius: 28 }}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Paragraph>{message}</Paragraph>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>Cancel</Button>
          <Button onPress={onConfirm} textColor={theme.colors.error}>Delete</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
