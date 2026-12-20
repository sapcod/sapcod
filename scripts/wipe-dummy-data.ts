import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function purgeAllDummyData() {
  console.log('🧹 Purging all dummy orders, inquiries, leads, and test data for a 100% fresh system...\n');

  // 1. Inquiries & Callbacks
  const inquiries = await prisma.contactInquiry.deleteMany({});
  console.log(`✓ Deleted ${inquiries.count} ContactInquiries`);

  const callbacks = await prisma.callbackRequest.deleteMany({});
  console.log(`✓ Deleted ${callbacks.count} CallbackRequests`);

  // 2. Appointments & Logs
  const appointmentLogs = await prisma.appointmentReminderLog.deleteMany({});
  console.log(`✓ Deleted ${appointmentLogs.count} AppointmentReminderLogs`);

  const appointments = await prisma.appointment.deleteMany({});
  console.log(`✓ Deleted ${appointments.count} Appointments`);

  // 3. Dummy Invoices, Projects, Milestones, Tasks, Escalations
  const invoices = await prisma.invoice.deleteMany({});
  console.log(`✓ Deleted ${invoices.count} Invoices`);

  const escalations = await prisma.taskEscalationLog.deleteMany({});
  console.log(`✓ Deleted ${escalations.count} TaskEscalationLogs`);

  const tasks = await prisma.task.deleteMany({});
  console.log(`✓ Deleted ${tasks.count} Tasks`);

  const milestones = await prisma.milestone.deleteMany({});
  console.log(`✓ Deleted ${milestones.count} Milestones`);

  const projects = await prisma.project.deleteMany({});
  console.log(`✓ Deleted ${projects.count} Projects`);

  // 4. Quotations / Orders
  const quotations = await prisma.quotation.deleteMany({});
  console.log(`✓ Deleted ${quotations.count} Quotations`);

  // 5. Support Tickets & Ticket Messages
  const ticketMessages = await prisma.ticketMessage.deleteMany({});
  console.log(`✓ Deleted ${ticketMessages.count} TicketMessages`);

  const tickets = await prisma.supportTicket.deleteMany({});
  console.log(`✓ Deleted ${tickets.count} SupportTickets`);

  // 6. Chat Messages & AI Visitor Sessions / Memories
  const chatMessages = await prisma.chatMessage.deleteMany({});
  console.log(`✓ Deleted ${chatMessages.count} ChatMessages`);

  const visitorMessages = await prisma.aiVisitorMessage.deleteMany({});
  console.log(`✓ Deleted ${visitorMessages.count} AiVisitorMessages`);

  const visitorSessions = await prisma.aiVisitorSession.deleteMany({});
  console.log(`✓ Deleted ${visitorSessions.count} AiVisitorSessions`);

  const userMemories = await prisma.userMemory.deleteMany({});
  console.log(`✓ Deleted ${userMemories.count} UserMemories`);

  // 7. Customer Leads & Memories (AI Leads)
  const customerMemories = await prisma.customerMemory.deleteMany({});
  console.log(`✓ Deleted ${customerMemories.count} CustomerMemories`);

  const customerLeads = await prisma.customerLead.deleteMany({});
  console.log(`✓ Deleted ${customerLeads.count} CustomerLeads`);

  // 8. Acquisition Leads, Proposals, Follow-ups, Activities
  const acqLeadActivities = await prisma.acquisitionLeadActivity.deleteMany({});
  console.log(`✓ Deleted ${acqLeadActivities.count} AcquisitionLeadActivities`);

  const acqFollowUps = await prisma.acquisitionFollowUp.deleteMany({});
  console.log(`✓ Deleted ${acqFollowUps.count} AcquisitionFollowUps`);

  const acqProposals = await prisma.acquisitionProposal.deleteMany({});
  console.log(`✓ Deleted ${acqProposals.count} AcquisitionProposals`);

  // Delete lead-specific onboarding entries
  const acqLeadOnboardings = await prisma.acquisitionOnboarding.deleteMany({
    where: { leadId: { not: null } },
  });
  console.log(`✓ Deleted ${acqLeadOnboardings.count} Lead-Specific Onboardings`);

  const acqLeads = await prisma.acquisitionLead.deleteMany({});
  console.log(`✓ Deleted ${acqLeads.count} AcquisitionLeads`);

  const acqDailyActivities = await prisma.acquisitionDailyActivity.deleteMany({});
  console.log(`✓ Deleted ${acqDailyActivities.count} AcquisitionDailyActivities`);

  const acqAuditLogs = await prisma.acquisitionAuditLog.deleteMany({});
  console.log(`✓ Deleted ${acqAuditLogs.count} AcquisitionAuditLogs`);

  const acqTasks = await prisma.acquisitionTask.deleteMany({});
  console.log(`✓ Deleted ${acqTasks.count} AcquisitionTasks`);

  // 9. Reset AcquisitionBudget actual spend to 0
  await prisma.acquisitionBudget.updateMany({
    data: { actualAmount: 0 },
  });
  console.log('✓ Reset AcquisitionBudget actual spend to 0');

  // 10. Reset AcquisitionPlan days to NOT_STARTED
  await prisma.acquisitionPlan.updateMany({
    data: { status: 'NOT_STARTED', completedDate: null },
  });
  console.log('✓ Reset AcquisitionPlan days to NOT_STARTED');

  // 11. Reset master onboarding checklist items to pristine state
  await prisma.acquisitionOnboarding.updateMany({
    where: { leadId: null },
    data: { isDone: false, clientAnswer: null, completedAt: null, notes: null },
  });
  console.log('✓ Reset Master Onboarding Checklist items to clean state');

  // 12. Activity Logs & Workflow Executions
  const activityLogs = await prisma.activityLog.deleteMany({});
  console.log(`✓ Deleted ${activityLogs.count} ActivityLogs`);

  const workflowExecutions = await prisma.workflowExecution.deleteMany({});
  console.log(`✓ Deleted ${workflowExecutions.count} WorkflowExecutions`);

  // 13. Delete dummy PromoPopups, NewsletterSubscribers & Partners
  try {
    const popups = await prisma.promoPopup.deleteMany({});
    console.log(`✓ Deleted ${popups.count} PromoPopups`);
  } catch {}
  try {
    const subs = await prisma.newsletterSubscriber.deleteMany({});
    console.log(`✓ Deleted ${subs.count} NewsletterSubscribers`);
  } catch {}
  try {
    await prisma.partnerEvent.deleteMany({});
    await prisma.partnerPayout.deleteMany({});
    await prisma.partnerPromoMaterial.deleteMany({});
    const partners = await prisma.partner.deleteMany({});
    console.log(`✓ Deleted ${partners.count} Partners`);
  } catch {}

  // 14. Delete dummy client users (keep admins & staff)
  const dummyClients = await prisma.user.findMany({
    where: { role: 'CLIENT' },
    select: { id: true, email: true },
  });

  for (const client of dummyClients) {
    await prisma.clientProfile.deleteMany({ where: { userId: client.id } });
    await prisma.user.delete({ where: { id: client.id } });
    console.log(`✓ Removed dummy client user: ${client.email}`);
  }

  console.log('\n✨ Database is now 100% clean and fresh!');
}

purgeAllDummyData()
  .catch((e) => {
    console.error('Error during cleanup:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

