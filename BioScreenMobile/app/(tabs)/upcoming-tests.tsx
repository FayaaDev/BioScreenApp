import { parseISO } from 'date-fns';
import { isCompletionCurrent, readCompletions, recordCompletion } from '../../lib/completion-history';
import { useEffect, useState, useContext, useCallback } from "react";
import {
  ScrollView,
  Linking,
  RefreshControl,
  I18nManager,
} from "react-native";
import { View, Text, Card, Button, TouchableOpacity, LoaderScreen, Colors } from 'react-native-ui-lib';
// import { Colors } from '@/constants/Colors';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../lib/api";
import { useToast } from "../../hooks/useToast";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import {
  calculateNextDueDate,
  ScreeningWithDetails,
} from "../../lib/screening-utils";
import Tooltip from "react-native-walkthrough-tooltip";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { SelectedPersonContext } from "../../context/SelectedPersonContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { LinearGradient } from "expo-linear-gradient";
import { useColorScheme } from "../../hooks/useColorScheme";
import { Colors as ThemeColors } from "../../constants/Colors";
import { medicalStorage } from "../../lib/medical-storage";
import { RecommendationEngine } from "../../lib/recommendationEngine";
import { GroupedRecs, RecCategory, Recommendation } from "../../lib/recommendations/types";

type UserDataResponse = {
  user: { name?: string; dateOfBirth: string; gender: string };
  screenings: ScreeningWithDetails[];
};

type CompletionResponse = {
  reminderStatus?: 'not_required' | 'no_contact' | 'scheduled' | 'disabled' | 'failed';
};

type FamilyMemberResponse = {
  familyMember: { name: string; dateOfBirth: string; gender: string };
  screenings: ScreeningWithDetails[];
};

// Helper function to get frequency text - now supports both languages
const getFrequencyText = (years: number, t: any) => {
  if (years === 0) return t("screening.frequency.oneTime");
  if (years === 1) return t("screening.frequency.everyYear");
  if (years === 2) return t("screening.frequency.every2Years");
  if (years === 3) return t("screening.frequency.every3Years");
  if (years === 4) return t("screening.frequency.every4Years");
  if (years === 5) return t("screening.frequency.every5Years");
  return t("screening.frequency.everyNYears", { years });
};

// Placeholder for ScreeningCard
const ScreeningCard = ({
  screening,
  onSchedule,
  onMarkCompleted,
  isRTL,
  userBirthDate,
  styles,
}: {
  screening: ScreeningWithDetails;
  onSchedule: () => void;
  onMarkCompleted: () => void;
  isRTL: boolean;
  userBirthDate: string;
  styles: any;
}) => {
  const [showTip, setShowTip] = useState(false);
  const { t } = useTranslation();
  const priority = screening.screening.priority;
  let priorityLabel = "";
  let priorityColor = "";
  if (priority === "strongly_recommended") {
    priorityLabel = t("screening.priority.stronglyRecommended");
    priorityColor = Colors.grey60; // grey
  } else if (priority === "recommended") {
    priorityLabel = t("screening.priority.recommended");
    priorityColor = Colors.grey50; // lighter grey
  }
  // Translate and color the status label for each status
  let statusLabel = screening.status;
  let statusLabelStyle = [styles.screeningStatus];
  if (screening.status === "later" || screening.status === "laterRecreated") {
    if (screening.status === "laterRecreated" && screening.nextDue) {
      statusLabel = t("home.statusTabs.later");
      const nextAppointmentText = t("screening.NextOPD", {
        date: new Date(screening.nextDue).toLocaleDateString("en-GB"),
      });
      statusLabelStyle = [
        styles.screeningStatus,
        {
          color: Colors.white,
          backgroundColor: Colors.white + '14',
          borderRadius: 8,
          paddingHorizontal: 8,
          paddingVertical: 2,
          alignSelf: "flex-end",
          overflow: "hidden",
          fontWeight: "bold",
        } as any,
      ];
      return (
        <Card
          backgroundColor={Colors.card}
          enableShadow
          elevation={3}
          style={[
            styles.screeningCard,
            { flexDirection: "row", position: "relative" },
          ]}
        >
          {/* Priority tag in top corner */}
          {priority && (
            <View
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                zIndex: 2,
                backgroundColor: priorityColor,
                borderRadius: 12,
                paddingHorizontal: 10,
                paddingVertical: 3,
                alignSelf: "flex-start",
              }}
            >
              <Text
                style={{
                  color: Colors.white,
                  fontSize: 12,
                  fontWeight: "bold",
                  fontFamily: "ReadexPro-Bold",
                }}
              >
                {priorityLabel}
              </Text>
            </View>
          )}
          {/* Details */}
          <View style={{ flex: 1 }}>
            {/* Name row: info icon, name */}
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={[styles.screeningTitle, { textAlign: "left" }]}>
                {screening.screening.name}
              </Text>
              {screening.screening?.description ? (
                <Tooltip
                  isVisible={showTip}
                  content={
                    <Text style={{ maxWidth: 200 }}>
                      {screening.screening.description}
                    </Text>
                  }
                  placement="top"
                  onClose={() => setShowTip(false)}
                  showChildInTooltip={false}
                  backgroundColor={Colors.overlay}
                >
                  <TouchableOpacity
                    onPress={() => setShowTip(true)}
                    style={{ marginStart: 8 }}
                  >
                    <MaterialCommunityIcons
                      name="information-outline"
                      size={18}
                      color={Colors.primary}
                    />
                  </TouchableOpacity>
                </Tooltip>
              ) : null}
            </View>
            {/* Status label below name row */}
            <View
              style={{ width: "100%", marginTop: 4, alignItems: "flex-start" }}
            >
              <View>
                <Text
                  style={[
                    ...statusLabelStyle,
                    { textAlign: "left", alignSelf: "flex-start" },
                  ]}
                >
                  {statusLabel}
                </Text>
              </View>
            </View>
            {/* Next appointment date for recreated tests */}
            <Text
              style={{
                color: Colors.white,
                fontSize: 14,
                marginBottom: 2,
                textAlign: "left",
                fontWeight: "bold",
                fontFamily: "ReadexPro-Bold",
              }}
            >
              {nextAppointmentText}
            </Text>
            {/* Repetition frequency */}
            {typeof screening.screening?.frequencyYears === "number" && (
              <Text
                style={{
                  color: Colors.white,
                  fontSize: 13,
                  marginTop: 2,
                  marginBottom: 2,
                  textAlign: "left",
                  fontFamily: "ReadexPro",
                }}
              >
                {getFrequencyText(screening.screening.frequencyYears, t)}
              </Text>
            )}
          </View>
          {/* Buttons */}
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <TouchableOpacity style={styles.actionButton} onPress={onSchedule}>
              <Text style={styles.actionButtonText}>
                {t("screening.bookWithSehhaty")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onMarkCompleted}
            >
              <Text style={styles.actionButtonText}>{t("screening.done")}</Text>
            </TouchableOpacity>
          </View>
        </Card>
      );
    } else {
      statusLabel = t("home.statusTabs.later");
    }
    statusLabelStyle = [
      styles.screeningStatus,
      {
        color: Colors.white,
        backgroundColor: Colors.white + '14',
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        alignSelf: "flex-end",
        overflow: "hidden",
        fontWeight: "bold",
      } as any,
    ];
  } else if (screening.status === "due") {
    statusLabel = t("home.statusTabs.due");
    statusLabelStyle = [
      styles.screeningStatus,
      {
        color: Colors.success,
        backgroundColor: Colors.success + '29',
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        alignSelf: "flex-end",
        overflow: "hidden",
        fontWeight: "bold",
      } as any,
    ];
  } else if (screening.status === "overdue") {
    statusLabel = t("home.statusTabs.overdue");
    statusLabelStyle = [
      styles.screeningStatus,
      {
        color: Colors.warning,
        backgroundColor: Colors.warning + '29',
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        alignSelf: "flex-end",
        overflow: "hidden",
        fontWeight: "bold",
      } as any,
    ];
  } else if (screening.status === "completed") {
    statusLabel = t("home.statusTabs.done");
    statusLabelStyle = [
      styles.screeningStatus,
      {
        color: Colors.success, // green-600
        backgroundColor: Colors.success + "10", // green-50
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        alignSelf: "flex-end",
        overflow: "hidden",
        fontWeight: "bold",
      } as any,
    ];
  }
  // Add language detection (for i18n)
  const language = isRTL ? "ar" : "en";
  // Calculate overdue years if needed
  let overdueYears: number | null = null;
  if (
    screening.status === "overdue" &&
    screening.screening?.startAge &&
    userBirthDate
  ) {
    const birthDate = parseISO(userBirthDate);
    const birthYear = birthDate.getFullYear();
    const targetYear = birthYear + screening.screening.startAge;
    const currentYear = new Date().getFullYear();
    overdueYears = currentYear - targetYear;
  }
  return (
    <Card
      backgroundColor={Colors.card}
      enableShadow
      elevation={3}
      style={[
        styles.screeningCard,
        { flexDirection: "row", position: "relative" },
      ]}
    >
      {/* Priority tag in top corner */}
      {priority && (
        <View
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            zIndex: 2,
            backgroundColor: priorityColor,
            borderRadius: 12,
            paddingHorizontal: 10,
            paddingVertical: 3,
            alignSelf: "flex-start",
          }}
        >
          <Text
            style={{
              color: Colors.white,
              fontSize: 12,
              fontWeight: "bold",
              fontFamily: "ReadexPro-Bold",
            }}
          >
            {priorityLabel}
          </Text>
        </View>
      )}
      {/* Details */}
      <View style={{ flex: 1, alignItems: "flex-start" }}>
        {/* Name row: info icon, name */}
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={[styles.screeningTitle, { textAlign: "left" }]}>
            {screening.screening.name}
          </Text>
          {screening.screening?.description ? (
            <Tooltip
              isVisible={showTip}
              content={
                <Text style={{ maxWidth: 200 }}>
                  {screening.screening.description}
                </Text>
              }
              placement="top"
              onClose={() => setShowTip(false)}
              showChildInTooltip={false}
              backgroundColor={Colors.overlay}
            >
              <TouchableOpacity
                onPress={() => setShowTip(true)}
                style={{ marginStart: 8 }}
              >
                <MaterialCommunityIcons
                  name="information-outline"
                  size={18}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            </Tooltip>
          ) : null}
        </View>
        {/* Status label below name row */}
        <View style={{ width: "100%", marginTop: 4, alignItems: "flex-start" }}>
          <View>
            <Text
              style={[
                ...statusLabelStyle,
                { textAlign: "left", alignSelf: "flex-start" },
              ]}
            >
              {statusLabel}
            </Text>
          </View>
        </View>
        {/* Repetition date below status */}
        {(screening.status === "completed" ||
          screening.status === "due" ||
          (screening.status !== "overdue" &&
            screening.status !== "completed" &&
            screening.status !== "due")) &&
          typeof screening.screening?.frequencyYears === "number" && (
            <Text
              style={{
                color: Colors.white,
                fontSize: 13,
                marginTop: 2,
                marginBottom: 2,
                textAlign: "left",
                fontFamily: "ReadexPro",
              }}
            >
              {getFrequencyText(screening.screening.frequencyYears, t)}
            </Text>
          )}
        {/* Next due message (only for original later, not recreated) */}
        {screening.status === "later" &&
          typeof screening.screening?.startAge === "number" &&
          userBirthDate && (
            <Text
              style={{
                color: Colors.white,
                fontSize: 14,
                marginBottom: 2,
                textAlign: "left",
                fontFamily: "ReadexPro",
              }}
            >
              {t("screening.takeAtAge", { age: screening.screening.startAge })}
            </Text>
          )}
        {/* Overdue years label */}
        {screening.status === "overdue" &&
          overdueYears !== null &&
          overdueYears > 0 && (
            <Text
              style={{
                color: Colors.white,
                fontSize: 14,
                marginBottom: 2,
                textAlign: "left",
                fontFamily: "ReadexPro",
              }}
            >
              {t("screening.overdueYears", {
                years: overdueYears,
                count: overdueYears,
              })}
            </Text>
          )}
      </View>
      {/* Buttons */}
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <TouchableOpacity style={styles.actionButton} onPress={onSchedule}>
          <Text style={styles.actionButtonText}>
            {t("screening.bookWithSehhaty")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={onMarkCompleted}>
          <Text style={styles.actionButtonText}>{t("screening.done")}</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
};

function calculateAge(dateOfBirth: string) {
  const dob = parseISO(dateOfBirth);
  const diff = Date.now() - dob.getTime();
  const age = new Date(diff).getUTCFullYear() - 1970;
  return age;
}

function calculateScreeningStats(screenings: ScreeningWithDetails[]) {
  const stats = { due: 0, overdue: 0, later: 0, completed: 0 };
  screenings.forEach((s) => {
    if (s.status === "due") stats.due++;
    else if (s.status === "overdue") stats.overdue++;
    else if (s.status === "later") stats.later++;
    else if (s.status === "completed") stats.completed++;
  });
  return stats;
}

function filterScreeningsByStatus(
  screenings: ScreeningWithDetails[],
  status: string,
) {
  if (status === "all") {
    // For 'all' status, show all screenings except completed non-repeatable ones
    return screenings.filter((s) => {
      if (s.status !== "completed") return true;
      // For completed screenings, only show repeatable ones with a next due date
      return s.screening.frequencyYears > 0 && s.nextDue;
    });
  }
  return screenings.filter((s) => s.status === status);
}

// Add sorting function for screenings
function sortScreenings(screenings: ScreeningWithDetails[]) {
  const statusOrder = { due: 1, overdue: 2, later: 0 };
  return [...screenings].sort((a, b) => {
    // First sort by status
    const statusDiff =
      (statusOrder[a.status as keyof typeof statusOrder] || 3) -
      (statusOrder[b.status as keyof typeof statusOrder] || 3);
    if (statusDiff !== 0) return statusDiff;

    // Then sort by name
    return (a.screening.name || "").localeCompare(b.screening.name || "");
  });
}

export default function UpcomingTests() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const { selectedPersonId, setSelectedPersonId } = useContext(
    SelectedPersonContext,
  );
  const isRTL = i18n.language === "ar";
  const currentLang = i18n.language === 'ar' ? 'ar' : 'en';
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [recommendations, setRecommendations] = useState<GroupedRecs | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const completionQueryKey = ['completedRecommendations', userId, selectedPersonId];
  const { data: completionHistory = [] } = useQuery({
    queryKey: completionQueryKey,
    queryFn: () => userId ? readCompletions(userId, selectedPersonId) : [],
    enabled: !!userId && !!selectedPersonId,
  });
  const completedRecommendations = completionHistory.filter(completion => isCompletionCurrent(completion)).map(({ rec }) => rec.key);

  // Mark recommendation as completed
  const handleMarkRecommendationComplete = async (rec: Recommendation, categoryName: RecCategory['name']) => {
    if (!userId) return;
    try {
      await recordCompletion(userId, selectedPersonId, rec, categoryName);
      queryClient.invalidateQueries({ queryKey: completionQueryKey });
      showToast({
        title: currentLang === 'ar' ? 'تم تسجيل التوصية كمكتملة' : 'Recommendation marked as completed',
        type: 'success',
      });
    } catch (error) {
      console.error('Error marking recommendation complete:', error);
      showToast({
        title: currentLang === 'ar' ? 'حدث خطأ' : 'An error occurred',
        type: 'error',
      });
    }
  };

  // Open Sehhaty booking
  const handleBookWithSehhaty = () => {
    Linking.openURL('https://www.moh.gov.sa/eServices/Sehhaty/Pages/default.aspx');
  };

  // Refetch family members when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: ["familyMembers", userId] });
      }
    }, [userId, queryClient])
  );

  // Force re-render when language changes
  useEffect(() => {
    const handleLanguageChange = () => {
      setRefreshKey((prev) => prev + 1);
    };
    i18n.on("languageChanged", handleLanguageChange);
    return () => i18n.off("languageChanged", handleLanguageChange);
  }, [i18n]);

  // Get initial tab from route params
  useEffect(() => {
    if (params?.initialTab) {
      setActiveTab(params.initialTab as string);
    }
  }, [params.initialTab]);

  // Load userId from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem("local_user_id").then((id) => {
      if (id) {
        setUserId(id);
      } else {
        // Create a new local user ID if it doesn't exist
        const newUserId = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        AsyncStorage.setItem("local_user_id", newUserId);
        setUserId(newUserId);
      }
    });
  }, []);

  // Fetch user profile and family members
  const { data: userProfile } = useQuery({
    queryKey: ["userProfile", userId],
    queryFn: async () => {
      if (!userId) return null;
      return await medicalStorage.getUserProfile(userId);
    },
    enabled: !!userId,
  });

  const { data: familyMembersList } = useQuery({
    queryKey: ["familyMembers", userId],
    queryFn: async () => {
      if (!userId) return [];
      return await medicalStorage.getFamilyMembers(userId);
    },
    enabled: !!userId,
    refetchOnMount: 'always',
    staleTime: 0,
  });

  // Load Bakker recommendations when user profile or selected person changes
  useEffect(() => {
    const loadRecommendations = async () => {
      let profileToEvaluate = null;
      
      if (selectedPersonId === 'user' && userProfile) {
        profileToEvaluate = userProfile;
      } else if (selectedPersonId !== 'user' && familyMembersList) {
        const member = familyMembersList.find((m) => m.id === selectedPersonId || m.id?.toString() === selectedPersonId);
        if (member && member.dateOfBirth && member.gender) {
          // Use the family member profile directly (it's already a MedicalProfile)
          profileToEvaluate = member;
        }
      }
      
      if (profileToEvaluate) {
        try {
          const result = await RecommendationEngine.evaluate({ profile: profileToEvaluate });
          setRecommendations(result.groupedRecs);
          // Auto-expand all categories initially
          const expanded: Record<string, boolean> = {};
          result.groupedRecs.groupedRecs.forEach((cat) => {
            expanded[cat.key] = true;
          });
          setExpandedCategories(expanded);
        } catch (error) {
          console.error('Recommendation Engine Error:', error);
          setRecommendations(null);
        }
      } else {
        setRecommendations(null);
      }
    };
    
    loadRecommendations();
  }, [userProfile, selectedPersonId, familyMembersList]);

  // Toggle category expansion
  const toggleCategory = (key: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Get color for recommendation category using dashboard status colors
  const getCategoryColor = (key: string): string => {
    switch (key) {
      case 'screening':
        return Colors.dashboardStatus.due; // Blue
      case 'counseling':
        return Colors.dashboardStatus.overdue; // Amber/Yellow
      case 'vaccination':
        return Colors.dashboardStatus.completed; // Green
      default:
        return Colors.dashboardStatus.later;
    }
  };

  // Get icon for recommendation category
  const getCategoryIcon = (key: string): string => {
    switch (key) {
      case 'screening':
        return 'clipboard-pulse';
      case 'counseling':
        return 'account-heart';
      case 'vaccination':
        return 'needle';
      default:
        return 'medical-bag';
    }
  };

  // Fetch screenings
  const { data: screeningsData } = useQuery({
    queryKey: ["screenings", userId, selectedPersonId],
    queryFn: async () => {
      if (!userId) return [];
      if (selectedPersonId === "user") {
        return await medicalStorage.getUserScreenings(userId);
      } else {
        return await medicalStorage.getFamilyMemberScreenings(userId, selectedPersonId);
      }
    },
    enabled: !!userId,
  });

  // Determine current person data
  let currentPerson: any = {
    name: t("common.you"),
    dateOfBirth: "",
    gender: "",
    height: "",
    weight: "",
    medicalConditions: [],
  };

  if (selectedPersonId === "user" && userProfile) {
    currentPerson = {
      ...userProfile,
      name: t("common.you"),
    };
  } else if (selectedPersonId !== "user" && familyMembersList) {
    const member = familyMembersList.find((m) => m.id === selectedPersonId);
    if (member) {
      currentPerson = member;
    }
  }

  const familyMembers = familyMembersList || [];
  const screenings: any[] = screeningsData || [];

  const currentPersonAge = currentPerson.dateOfBirth
    ? calculateAge(currentPerson.dateOfBirth)
    : null;
  const currentPersonName = currentPerson.name || t("common.you");
  const currentPersonGender = currentPerson.gender || "";

  // Calculate BMI
  const calculateBMI = (height: string, weight: string) => {
    const h = parseFloat(height) / 100;
    const w = parseFloat(weight);
    if (!h || !w) return null;
    return (w / (h * h)).toFixed(1);
  };

  const bmi = calculateBMI(currentPerson.height, currentPerson.weight);

  const getBMICategory = (bmiValue: string | number) => {
    const bmi = typeof bmiValue === 'string' ? parseFloat(bmiValue) : bmiValue;
    if (bmi < 18.5) return t("family.bmiCategory.underweight");
    if (bmi < 25) return t("family.bmiCategory.normal");
    if (bmi < 30) return t("family.bmiCategory.overweight");
    if (bmi < 35) return t("family.bmiCategory.obese1");
    if (bmi < 40) return t("family.bmiCategory.obese2");
    return t("family.bmiCategory.obese3");
  };

  const stats = calculateScreeningStats(screenings);

  // Helper to create tab color object from dashboardStatus color
  const createTabColor = (baseColor: string) => ({
    background: baseColor + '20',
    text: baseColor,
    border: baseColor,
  });

  // Tabs logic - now using recommendation categories
  const tabOptions = [
    { key: "all", label: currentLang === 'ar' ? 'الكل' : 'All', color: undefined },
    { key: "screening", label: currentLang === 'ar' ? 'الفحوصات' : 'Screenings', color: createTabColor(Colors.dashboardStatus.due) },
    { key: "counseling", label: currentLang === 'ar' ? 'المشورات' : 'Counselings', color: createTabColor(Colors.dashboardStatus.overdue) },
    { key: "vaccination", label: currentLang === 'ar' ? 'التطعيمات' : 'Vaccinations', color: createTabColor(Colors.dashboardStatus.completed) },
  ];

  let filteredScreenings = screenings;
  if (activeTab === "all") {
    filteredScreenings = screenings.filter(s => s.status !== "completed");
    filteredScreenings = sortScreenings(filteredScreenings);
  } else if (activeTab !== "all") {
    filteredScreenings = filterScreeningsByStatus(screenings, activeTab);
  }

  // Filter Bakker recommendations based on active tab and exclude completed ones
  const filteredRecommendations = recommendations?.groupedRecs
    .map((category) => ({
      ...category,
      recs: category.recs.filter(rec => !completedRecommendations.includes(rec.key)),
    }))
    .filter((category) => {
      if (activeTab === "all") return category.recs.length > 0;
      return category.key === activeTab && category.recs.length > 0;
    }) || [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries();
    } catch (error) {
      console.error("Error refreshing data:", error);
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);

  // Mutations
  const markCompletedMutation = useMutation({
    mutationFn: async (screening: any) => {
      const now = new Date();
      if (!userId) throw new Error("No profile selected");
      if (selectedPersonId !== "user") {
        return apiRequest<CompletionResponse>(
          "POST",
          `/api/family/${selectedPersonId}/screenings/${screening.screeningId}/complete`,
          {
            screeningRecordId: screening.id,
            lastCompleted: now.toISOString(),
          },
          userId,
        );
      } else {
        return apiRequest<CompletionResponse>("PUT", `/api/user-screenings/${screening.id}`, {
          lastCompleted: now.toISOString(),
          status: "completed",
        }, userId);
      }
    },
    onSuccess: async (data) => {
      if (userId && selectedPersonId === "user") {
        try {
          await medicalStorage.fetchAndSyncScreenings(userId);
        } catch {
          // The server has already saved completion; a refresh can retry local sync.
          console.warn("Could not refresh saved screenings");
        }
      }
      queryClient.invalidateQueries();
      const reminderUnavailable = data.reminderStatus === "failed"
        || data.reminderStatus === "disabled"
        || data.reminderStatus === "no_contact";
      showToast({
        title: isRTL ? "تم تسجيل اكتمال الفحص" : "Screening completion saved",
        description: reminderUnavailable
          ? (isRTL ? "لم تتم جدولة تذكير للفحص القادم." : "No reminder was scheduled for your next screening.")
          : undefined,
        type: reminderUnavailable ? "info" : "success",
      });
    },
    onError: (error: any) => {
      showToast({
        title: isRTL ? "خطأ" : "Error",
        description: error.message || (isRTL ? "حدث خطأ" : "An error occurred"),
        type: "error",
      });
    },
  });

  const handleMarkCompleted = (screening: ScreeningWithDetails) => {
    markCompletedMutation.mutate(screening);
  };

  const handleScheduleScreening = async (screening: ScreeningWithDetails) => {
    const sehhatyAppStoreUrl =
      "https://apps.apple.com/sa/app/%D8%B5%D8%AD%D8%AA%D9%8A-sehhaty/id1459266578?l";
    try {
      const supported = await Linking.canOpenURL(sehhatyAppStoreUrl);
      if (supported) {
        await Linking.openURL(sehhatyAppStoreUrl);
      } else {
        showToast({
          title: isRTL ? "خطأ" : "Error",
          description: isRTL
            ? "لا يمكن فتح رابط التطبيق"
            : "Cannot open app link",
          type: "error",
        });
      }
    } catch (error) {
      showToast({
        title: isRTL ? "خطأ" : "Error",
        description: isRTL
          ? "حدث خطأ أثناء فتح التطبيق"
          : "An error occurred while opening the app",
        type: "error",
      });
    }
  };

  const styles = {
    centered: {
      flex: 1,
      justifyContent: "center" as const,
      alignItems: "center" as const,
      backgroundColor: Colors.background,
    },
    loadingText: {
      marginTop: 12,
      fontSize: 16,
      color: Colors.primary,
      fontFamily: "ReadexPro",
    },
    header: {
      paddingHorizontal: 16,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
      overflow: "hidden" as const,
      minHeight: 160,
      alignItems: "flex-start" as const,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "bold" as const,
      marginBottom: 2,
      fontFamily: "ReadexPro-Bold",
      color: Colors.white,
    },
    headerSubtitle: {
      fontSize: 20,
      fontFamily: "ReadexPro",
      color: Colors.white,
    },
    screeningCard: {
      backgroundColor: Colors.card,
      borderRadius: 12,
      padding: 16,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      elevation: 2,
    },
    screeningTitle: {
      fontSize: 16,
      fontWeight: "bold" as const,
      color: Colors.text,
      marginBottom: 4,
      fontFamily: "ReadexPro-Bold",
    },
    screeningStatus: { fontSize: 14, color: Colors.textSecondary, fontFamily: "ReadexPro" },
    actionButton: {
      backgroundColor: Colors.primary,
      borderRadius: 8,
      paddingVertical: 6,
      paddingHorizontal: 12,
      marginLeft: 4,
    },
    actionButtonText: {
      color: Colors.white,
      fontWeight: "bold" as const,
      fontFamily: "ReadexPro-Bold",
    },
    familySelector: {
      marginTop: 8,
      marginBottom: 8,
    },
    familyButton: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderRadius: 20,
      paddingVertical: 8,
      paddingHorizontal: 20,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    familyButtonSelected: {
      backgroundColor: Colors.white,
      borderColor: Colors.white,
    },
    familyButtonText: {
      color: Colors.white,
      fontWeight: "bold" as const,
      fontFamily: "ReadexPro-Bold",
    },
    familyButtonSelectedText: {
      color: Colors.primary,
      fontWeight: "bold" as const,
      fontFamily: "ReadexPro-Bold",
    },
    tabsRow: {
      flexDirection: "row" as const,
      justifyContent: "space-around" as const,
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    tabButton: {
      flex: 1,
      alignItems: "center" as const,
      paddingVertical: 8,
      borderRadius: 16,
      marginHorizontal: 4,
      backgroundColor: Colors.card,
    },
    tabButtonText: {
      color: Colors.text,
      fontFamily: "ReadexPro",
      fontSize: 14,
    },
    screeningsList: {
      flex: 1,
    },
    emptyText: {
      color: Colors.text,
      textAlign: "center" as const,
      fontFamily: "ReadexPro",
      marginTop: 16,
    },
  };

  // Loading and error states
  if (!userId) {
    return (
      <LoaderScreen color={Colors.primary} message={t("common.loading")} backgroundColor={Colors.background} />
    );
  }

  const getConditionTranslationKey = (condition: string): string => {
    const map: { [key: string]: string } = {
      'قلة النشاط البدني': 'physicalInactivity',
      'تدخين التبغ': 'tobaccoSmoking',
      'مرض ارتفاع ضغط الدم': 'hypertension',
      'داء السكري': 'diabetes',
      'تاريخ لمرض قلبي وعائي': 'cardiovascularHistory',
      'مرض عضوي مزمن': 'chronicOrganDisease',
      'قراءات مرتفعة لضغط الدم': 'highBloodPressureReadings',
      'تاريخ عائلي للسكري': 'familyDiabetesHistory',
      'تاريخ لسكري الحمل': 'gestationalDiabetesHistory',
      'تاريخ جنسي': 'sexualHistory'
    };
    return map[condition] || condition;
  };

  return (
    <ScrollView
      key={refreshKey}
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{ paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[Colors.primary]} // Android
          tintColor={Colors.primary} // iOS
          title={t("common.refreshing")} // iOS
          titleColor={Colors.primary} // iOS
        />
      }
    >
      <LinearGradient
        colors={
          colorScheme === "dark"
            ? ThemeColors.dark.headerGradient
            : ThemeColors.light.headerGradient
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.header,
          { paddingTop: insets.top + 16, paddingBottom: 16 },
        ]}
      >
        <View style={{ width: '100%' }}>
          {/* Removed the Hello/Greeting Title as requested */}

          <View style={{ width: '100%', gap: 12 }}>
            {/* Gender and Age Row */}
            {(currentPersonGender || currentPersonAge !== null) && (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Text style={{ color: Colors.white, fontFamily: 'ReadexPro', fontSize: 14 }}>
                  {currentPersonGender === "male" ? t("common.male") : currentPersonGender === "female" ? t("common.female") : "-"}
                </Text>
                {currentPersonAge !== null && (
                  <>
                    <Text style={{ color: Colors.white, fontFamily: 'ReadexPro', fontSize: 14 }}>•</Text>
                    <Text style={{ color: Colors.white, fontFamily: 'ReadexPro', fontSize: 14 }}>
                      {currentPersonAge < 1 
                        ? (currentLang === 'ar' ? 'أقل من سنة' : 'Less than 1 year')
                        : `${currentPersonAge} ${currentLang === 'ar' ? 'سنة' : 'years'}`
                      }
                    </Text>
                  </>
                )}
              </View>
            )}

            {/* BMI Row */}
            {bmi && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: Colors.white, fontFamily: 'ReadexPro', fontSize: 14 }}>
                  {t("family.bmi")}:
                </Text>
                <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 }}>
                  <Text style={{ color: Colors.white, fontFamily: 'ReadexPro-Bold', fontSize: 14 }}>
                    {bmi} ({getBMICategory(bmi)})
                  </Text>
                </View>
              </View>
            )}

            {/* Medical Conditions Row */}
            {currentPerson.medicalConditions && currentPerson.medicalConditions.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <Text style={{ color: Colors.white, fontFamily: 'ReadexPro', fontSize: 14, marginTop: 6 }}>
                  {t("family.medicalConditions")}:
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', flex: 1, marginLeft: 16 }}>
                  {currentPerson.medicalConditions.map((condition: string, index: number) => {
                    const translationKey = getConditionTranslationKey(condition);
                    return (
                      <View key={index} style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 }}>
                        <Text style={{ color: Colors.white, fontFamily: 'ReadexPro-Bold', fontSize: 12 }}>
                          {t(`family.conditions.${translationKey}`, { defaultValue: condition })}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </View>
        {/* Family selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.familySelector}
          contentContainerStyle={{
            gap: 8,
            paddingHorizontal: 8,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <TouchableOpacity
            style={[
              styles.familyButton,
              selectedPersonId === "user" && styles.familyButtonSelected,
            ]}
            onPress={() => setSelectedPersonId("user")}
          >
            <Text
              style={[
                styles.familyButtonText,
                selectedPersonId === "user" && styles.familyButtonSelectedText,
              ]}
            >
              {t("common.you")}
            </Text>
          </TouchableOpacity>
          {familyMembers.map((member: any) => (
            <TouchableOpacity
              key={member.id}
              style={[
                styles.familyButton,
                selectedPersonId === member.id.toString() &&
                styles.familyButtonSelected,
              ]}
              onPress={() => setSelectedPersonId(member.id.toString())}
            >
              <Text
                style={[
                  styles.familyButtonText,
                  selectedPersonId === member.id.toString() &&
                  styles.familyButtonSelectedText,
                ]}
              >
                {member.relationship ? t(`family.relationships.${member.relationship}`, { defaultValue: member.relationship }) : (member.name || "Member")}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </LinearGradient>

      {/* Tabs */}
      <View style={[styles.tabsRow]}>
        {
          tabOptions.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabButton,
                activeTab === tab.key &&
                tab.color && {
                  backgroundColor: tab.color.background,
                  borderColor: tab.color.border,
                  borderWidth: 1,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text
                style={[
                  styles.tabButtonText,
                  activeTab === tab.key &&
                  tab.color && { color: tab.color.text, fontWeight: "bold" },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))
        }
      </View>

      {/* Bakker Recommendations Section */}
      {filteredRecommendations.length > 0 ? (
        <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 18, fontFamily: 'ReadexPro-Bold', color: Colors.text }}>
              {currentLang === 'ar' ? 'التوصيات الصحية' : 'Health Recommendations'}
            </Text>
            <View style={{ backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: Colors.white, fontFamily: 'ReadexPro-Bold', fontSize: 12 }}>
                {filteredRecommendations.reduce((sum, cat) => sum + cat.recs.length, 0)}
              </Text>
            </View>
          </View>

          {filteredRecommendations.map((category) => (
            <Card
              key={category.key}
              marginB-s3
              backgroundColor={Colors.card}
              enableShadow
              elevation={3}
              style={{ borderRadius: 16, overflow: 'hidden' }}
            >
              {/* Category Header - Clickable to expand/collapse */}
              <TouchableOpacity
                onPress={() => toggleCategory(category.key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 16,
                  backgroundColor: getCategoryColor(category.key) + '15',
                  borderBottomWidth: expandedCategories[category.key] ? 1 : 0,
                  borderBottomColor: Colors.border,
                }}
              >
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: getCategoryColor(category.key),
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: I18nManager.isRTL ? 0 : 12,
                  marginLeft: I18nManager.isRTL ? 12 : 0,
                }}>
                  <MaterialCommunityIcons
                    name={getCategoryIcon(category.key) as any}
                    size={22}
                    color={Colors.white}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontFamily: 'ReadexPro-Bold',
                    fontSize: 16,
                    color: getCategoryColor(category.key),
                  }}>
                    {category.name[currentLang]}
                  </Text>
                  <Text style={{
                    fontFamily: 'ReadexPro',
                    fontSize: 12,
                    color: Colors.textSecondary,
                  }}>
                    {category.recs.length} {currentLang === 'ar' ? 'توصية' : 'recommendation(s)'}
                  </Text>
                </View>
                <Ionicons
                  name={expandedCategories[category.key] ? 'chevron-up' : 'chevron-down'}
                  size={24}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>

              {/* Recommendations List */}
              {expandedCategories[category.key] && (
                <View style={{ padding: 12 }}>
                  {category.recs.map((rec, index) => (
                    <View
                      key={rec.key}
                      style={{
                        paddingVertical: 12,
                        borderBottomWidth: index < category.recs.length - 1 ? 1 : 0,
                        borderBottomColor: Colors.border,
                      }}
                    >
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                      }}>
                        <View style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: getCategoryColor(category.key),
                          marginTop: 6,
                          marginRight: I18nManager.isRTL ? 0 : 10,
                          marginLeft: I18nManager.isRTL ? 10 : 0,
                        }} />
                        <View style={{ flex: 1 }}>
                          <Text style={{
                            fontFamily: 'ReadexPro-SemiBold',
                            fontSize: 14,
                            color: getCategoryColor(category.key),
                            marginBottom: 4,
                          }}>
                            {rec.name[currentLang]}
                          </Text>
                          <Text style={{
                            fontFamily: 'ReadexPro',
                            fontSize: 12,
                            color: Colors.textSecondary,
                            lineHeight: 18,
                          }}>
                            {rec.articulation.text[currentLang]}
                          </Text>
                        </View>
                      </View>
                      
                      {/* Action Buttons */}
                      <View style={{
                        flexDirection: 'row',
                        justifyContent: 'flex-end',
                        gap: 8,
                        marginTop: 12,
                        paddingLeft: I18nManager.isRTL ? 0 : 18,
                        paddingRight: I18nManager.isRTL ? 18 : 0,
                      }}>
                        <TouchableOpacity
                          onPress={handleBookWithSehhaty}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: Colors.primary,
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 8,
                            gap: 6,
                          }}
                        >
                          <MaterialCommunityIcons name="calendar-check" size={16} color={Colors.white} />
                          <Text style={{
                            fontFamily: 'ReadexPro-SemiBold',
                            fontSize: 12,
                            color: Colors.white,
                          }}>
                            {currentLang === 'ar' ? 'احجز مع صحتي' : 'Book with Sehhaty'}
                          </Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity
                          onPress={() => handleMarkRecommendationComplete(rec, category.name)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: Colors.dashboardStatus.completed,
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 8,
                            gap: 6,
                          }}
                        >
                          <Ionicons name="checkmark-circle" size={16} color={Colors.white} />
                          <Text style={{
                            fontFamily: 'ReadexPro-SemiBold',
                            fontSize: 12,
                            color: Colors.white,
                          }}>
                            {currentLang === 'ar' ? 'تم' : 'Done'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </Card>
          ))}
        </View>
      ) : (
        <View style={{ paddingHorizontal: 16, paddingVertical: 40, alignItems: 'center' }}>
          <Ionicons name="clipboard-outline" size={64} color={Colors.textSecondary} style={{ opacity: 0.5, marginBottom: 16 }} />
          <Text style={{ fontFamily: 'ReadexPro-SemiBold', fontSize: 16, color: Colors.textSecondary, textAlign: 'center' }}>
            {currentLang === 'ar' ? 'لم يتم العثور على توصيات' : 'No recommendations found'}
          </Text>
          <Text style={{ fontFamily: 'ReadexPro', fontSize: 14, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, opacity: 0.7 }}>
            {currentLang === 'ar' ? 'لا توجد توصيات صحية لهذه الفئة' : 'No health recommendations for this category'}
          </Text>
        </View>
      )}

      {/* Screenings List - only show when there are screenings */}
      {filteredScreenings.length > 0 && (
      <View
        style={{
          padding: 16,
        }}
      >
        <ScrollView
          style={styles.screeningsList}
          contentContainerStyle={{ gap: 7, paddingBottom: 32 }}
        >
          {filteredScreenings.map((screening, index) => (
              <ScreeningCard
                key={
                  screening.id !== 0
                    ? screening.id
                    : `${screening.screening?.name || 'screening'}-${index}`
                }
                screening={screening}
                onSchedule={() => handleScheduleScreening(screening)}
                onMarkCompleted={() => handleMarkCompleted(screening)}
                isRTL={true}
                userBirthDate={currentPerson.dateOfBirth}
                styles={styles}
              />
            ))}
        </ScrollView>
      </View>
      )}
    </ScrollView>
  );
}
