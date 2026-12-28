import { PRO_ROUTINE_TEMPLATES } from "@/lib/practicalTemplates";
import { localizeRoutine } from "@/lib/localizedContent";
import { isProEdition } from "@/lib/edition";
import { useTranslation } from "@/hooks/useTranslation";
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { useRoutineStore } from "@/stores/routineStore";
import { useFontScale } from "@/hooks/useFontScale";
import { useThemeMode } from "@/hooks/useThemeMode";
import { ThemeColors } from "@/constants/theme";

/**
 * RoutinesListScreen — Listagem, edição e criação de rotinas
 *
 * Permite visualizar rotinas pré-configuradas, criar novas, editar e excluir
 * as personalizadas.
 */
export default function RoutinesListScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { fontSize } = useFontScale();
  const { colors } = useThemeMode();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [showExamples, setShowExamples] = useState(false);
  const routines = useRoutineStore((state) => state.routines);
  const execution = useRoutineStore((state) => state.execution);
  const startExecution = useRoutineStore((state) => state.startExecution);
  const deleteRoutine = useRoutineStore((state) => state.deleteRoutine);
  const resetToDefaults = useRoutineStore((state) => state.resetToDefaults);

  const handleStartRoutine = (routineId: string) => {
    const current = useRoutineStore.getState().execution;
    if (current && current.completedAt === null && current.routineId !== routineId) {
      Alert.alert(t("Substituir rotina em andamento?"), t("O progresso da rotina atual será encerrado para iniciar a outra."), [
        { text: t("Cancelar"), style: "cancel" },
        { text: t("Substituir"), style: "destructive", onPress: () => {
          if (startExecution(routineId, true)) router.push("/routine-execution");
        } },
      ]);
      return;
    }
    // Reopening a saved execution preserves the current step and paused timer.
    if (execution?.routineId === routineId || startExecution(routineId)) {
      router.push("/routine-execution");
    }
  };

  const handleDeleteRoutine = (id: string, name: string) => {
    Alert.alert(
      t("Excluir rotina"),
      t("A rotina \"{0}\" será removida. Deseja continuar?", name),
      [
        { text: t("Cancelar"), style: "cancel" },
        { text: t("Excluir"), style: "destructive", onPress: () => deleteRoutine(id) },
      ]
    );
  };

  const handleReset = () => {
    Alert.alert(
      t("Restaurar padrões"),
      t("Isso irá remover todas as rotinas personalizadas e restaurar as rotinas padrão. Deseja continuar?"),
      [
        { text: t("Cancelar"), style: "cancel" },
        { text: t("Restaurar"), style: "destructive", onPress: resetToDefaults },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: t("Minhas Rotinas"),
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
        }}
      />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Pressable
          style={styles.newButton}
          onPress={() => router.push("/routines/new")}
          accessibilityRole="button"
          accessibilityLabel={t("Criar nova rotina")}
        >
          <Text style={[styles.newButtonText, { fontSize: fontSize(16) }]}>{t("+ Nova rotina")}</Text>
        </Pressable>

        {isProEdition && <View style={styles.routineCard}>
          <Pressable style={styles.manageButton} accessibilityRole="button"
            accessibilityLabel={t("Exemplos de rotinas")} accessibilityState={{ expanded: showExamples }}
            onPress={() => setShowExamples(!showExamples)}>
            <Text style={[styles.routineName, { fontSize: fontSize(20) }]}>{t("Exemplos de rotinas")}</Text>
          </Pressable>
          {showExamples && <>
            <Text style={[styles.routineDescription, { fontSize: fontSize(14) }]}>
              {t("Escolha um exemplo para adaptar antes de salvar. Seus dados atuais serão preservados.")}
            </Text>
            {PRO_ROUTINE_TEMPLATES.map((example) => <Pressable key={example.id}
              style={[styles.manageButton, { minHeight: 48, justifyContent: "center" }]}
              accessibilityRole="button" accessibilityLabel={t("Usar {0} como modelo", t(example.name))}
              onPress={() => router.push({ pathname: "/routines/new", params: { template: example.id } })}>
              <Text style={[styles.manageButtonText, { fontSize: fontSize(16) }]}>{t(example.name)}</Text>
            </Pressable>)}
          </>}
        </View>}

        {routines.map((routine) => localizeRoutine(routine, t)).map((routine) => (
          <View key={routine.id} style={styles.routineCard}>
            <Text style={[styles.routineName, { fontSize: fontSize(20) }]}>{routine.name}</Text>
            {routine.description && (
              <Text style={[styles.routineDescription, { fontSize: fontSize(14) }]}>
                {routine.description}
              </Text>
            )}

            <View style={styles.stepsPreview}>
              {routine.steps.slice(0, 3).map((step, index) => (
                <Text key={step.id} style={[styles.stepText, { fontSize: fontSize(14) }]}>
                  {index + 1}. {step.title}
                </Text>
              ))}
              {routine.steps.length > 3 && (
                <Text style={[styles.moreSteps, { fontSize: fontSize(12) }]}>{t(routine.steps.length === 4 ? "+{0} passo" : "+{0} passos", routine.steps.length - 3)}</Text>
              )}
            </View>

            <Pressable
              style={styles.startButton}
              onPress={() => handleStartRoutine(routine.id)}
              accessibilityRole="button"
              accessibilityLabel={execution?.routineId === routine.id ? t("Continuar rotina {0}", routine.name) : t("Iniciar rotina {0}", routine.name)}
              accessibilityHint={t("Começa a execução passo a passo desta rotina")}
            >
              <Text style={[styles.startButtonText, { fontSize: fontSize(16) }]}>{execution?.routineId === routine.id ? t("Voltar à rotina") : t("Iniciar Rotina")}</Text>
            </Pressable>

            {isProEdition && (
              <Pressable style={[styles.manageButton, { minHeight: 48, justifyContent: "center" }]}
                onPress={() => router.push({ pathname: "/routines/new", params: { template: routine.id } })}
                accessibilityRole="button" accessibilityLabel={t("Usar {0} como modelo", routine.name)}>
                <Text style={[styles.manageButtonText, { fontSize: fontSize(14) }]}>{t("Usar como modelo")}</Text>
              </Pressable>
            )}
            {/* Editar/excluir apenas nas rotinas criadas pelo usuário */}
            {!routine.isDefault && (
              <View style={styles.manageRow}>
                <Pressable
                  style={styles.manageButton}
                  onPress={() => router.push(`/routines/new?id=${routine.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={t("Editar rotina {0}", routine.name)}
                >
                  <Text style={[styles.manageButtonText, { fontSize: fontSize(14) }]}>{t("Editar")}</Text>
                </Pressable>
                <Pressable
                  style={styles.manageButton}
                  onPress={() => handleDeleteRoutine(routine.id, routine.name)}
                  accessibilityRole="button"
                  accessibilityLabel={t("Excluir rotina {0}", routine.name)}
                >
                  <Text style={[styles.manageButtonTextDelete, { fontSize: fontSize(14) }]}>{t("Excluir")}</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}

        {/* Reset */}
        <Pressable
          style={styles.resetButton}
          onPress={handleReset}
          accessibilityRole="button"
          accessibilityLabel={t("Restaurar rotinas padrão")}
          accessibilityHint={t("Remove rotinas personalizadas e volta às rotinas padrão")}
        >
          <Text style={[styles.resetButtonText, { fontSize: fontSize(16) }]}>{t("Restaurar padrões")}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: 24,
      gap: 16,
      paddingBottom: 80, // Espaço para o EmergencyFab
    },
    routineCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    routineName: {
      color: colors.text,
      fontWeight: "600",
    },
    routineDescription: {
      color: colors.textMuted,
    },
    stepsPreview: {
      gap: 4,
    },
    stepText: {
      color: colors.textSecondary,
    },
    moreSteps: {
      color: colors.textMuted,
      fontStyle: "italic",
    },
    startButton: {
      backgroundColor: colors.accent,
      paddingVertical: 14,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 8,
    },
    startButtonText: {
      color: colors.accentText,
      fontWeight: "600",
    },
    newButton: {
      backgroundColor: "transparent",
      borderWidth: 2,
      borderColor: colors.accent,
      borderRadius: 8,
      paddingVertical: 14,
      alignItems: "center",
      marginBottom: 16,
    },
    newButtonText: {
      color: colors.accent,
      fontWeight: "600",
    },
    manageRow: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 24,
      marginTop: 4,
    },
    manageButton: {
      paddingVertical: 8,
      paddingHorizontal: 12,
    },
    manageButtonText: {
      color: colors.accent,
    },
    manageButtonTextDelete: {
      color: colors.warm,
    },
    resetButton: {
      backgroundColor: "transparent",
      paddingVertical: 14,
      borderRadius: 8,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.warm,
    },
    resetButtonText: {
      color: colors.warm,
    },
  });
