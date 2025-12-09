import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { 
  createBusinessCard, 
  getAllBusinessCards, 
  getBusinessCardById,
  updateBusinessCard, 
  deleteBusinessCard,
  createEvent,
  getAllEvents,
  deleteEvent,
  createIndustry,
  getAllIndustries,
  deleteIndustry,
  createStatus,
  getAllStatuses,
  deleteStatus,
  getAllUsers
} from "./db";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // Users for Contact Person dropdown
  users: router({
    list: publicProcedure.query(async () => {
      return getAllUsers();
    }),
  }),

  event: router({
    list: publicProcedure.query(async () => {
      return getAllEvents();
    }),
    create: publicProcedure
      .input(z.object({ name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        const eventId = await createEvent({ name: input.name });
        return { id: eventId, name: input.name };
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteEvent(input.id);
        return { success };
      }),
  }),

  industry: router({
    list: publicProcedure.query(async () => {
      return getAllIndustries();
    }),
    create: publicProcedure
      .input(z.object({ name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        const industryId = await createIndustry({ name: input.name });
        return { id: industryId, name: input.name };
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteIndustry(input.id);
        return { success };
      }),
  }),

  status: router({
    list: publicProcedure.query(async () => {
      return getAllStatuses();
    }),
    create: publicProcedure
      .input(z.object({ name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        const statusId = await createStatus({ name: input.name });
        return { id: statusId, name: input.name };
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteStatus(input.id);
        return { success };
      }),
  }),

  businessCard: router({
    list: publicProcedure.query(async () => {
      return getAllBusinessCards();
    }),

    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return getBusinessCardById(input.id);
      }),

    // Upload image and extract business card info via OCR
    upload: publicProcedure
      .input(z.object({
        imageBase64: z.string(),
        mimeType: z.string().default("image/jpeg"),
        leadsResource: z.number().nullable().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Get the current user's name for Created By
        const createdBy = ctx.user?.name || ctx.user?.email || null;
        const buffer = Buffer.from(input.imageBase64, "base64");
        const ext = input.mimeType.split("/")[1] || "jpg";
        const fileKey = `business-cards/${nanoid()}/${nanoid()}.${ext}`;
        
        const { url: imageUrl } = await storagePut(fileKey, buffer, input.mimeType);

        const ocrResult = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are a business card OCR assistant. Extract the following information from the business card image:
- name: Full name of the person (名前)
- email: Email address (メールアドレス)
- companyWebsite: Company website URL (会社のホームページリンク)
- companyAddress: Company address (会社の住所)
- company: Company or organization name (会社名)
- mobile: Mobile phone number (携帯番号)
- title: Job title or position - THIS IS VERY IMPORTANT (肩書き)
- department: Department name (部署)
- phone: Office phone number (電話番号)
- industry: Industry type based on the company (can be inferred)

Return ONLY a valid JSON object with these fields. If a field cannot be found, use null.
Example: {"name": "山田太郎", "email": "yamada@example.com", "companyWebsite": "https://example.co.jp", "companyAddress": "東京都渋谷区...", "company": "株式会社Example", "mobile": "090-1234-5678", "title": "代表取締役CEO", "department": "経営企画部", "phone": "03-1234-5678", "industry": "IT・テクノロジー"}`,
            },
            {
              role: "user",
              content: [
                { type: "text", text: "Please extract the business card information from this image." },
                { type: "image_url", image_url: { url: imageUrl, detail: "high" } },
              ],
            },
          ],
        });

        let extractedData = {
          name: null as string | null,
          email: null as string | null,
          companyWebsite: null as string | null,
          companyAddress: null as string | null,
          company: null as string | null,
          mobile: null as string | null,
          title: null as string | null,
          department: null as string | null,
          phone: null as string | null,
          industry: null as string | null,
        };

        try {
          const rawContent = ocrResult.choices[0]?.message?.content || "{}";
          const content = typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            extractedData = { ...extractedData, ...JSON.parse(jsonMatch[0]) };
          }
        } catch (e) {
          console.error("Failed to parse OCR result:", e);
        }

        const cardId = await createBusinessCard({
          name: extractedData.name,
          email: extractedData.email,
          companyWebsite: extractedData.companyWebsite,
          companyAddress: extractedData.companyAddress,
          company: extractedData.company,
          mobile: extractedData.mobile,
          title: extractedData.title,
          department: extractedData.department,
          phone: extractedData.phone,
          industry: extractedData.industry,
          leadsResource: input.leadsResource ?? null,
          createdBy: createdBy,
          imageUrl,
          imageKey: fileKey,
        });

        return {
          id: cardId,
          ...extractedData,
          imageUrl,
          leadsResource: input.leadsResource ?? null,
        };
      }),

    // Re-OCR existing business card image
    reocr: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const card = await getBusinessCardById(input.id);
        if (!card || !card.imageUrl) {
          throw new Error("Business card or image not found");
        }

        const ocrResult = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are a business card OCR assistant. Extract the following information from the business card image:
- name: Full name of the person (名前)
- email: Email address (メールアドレス)
- companyWebsite: Company website URL (会社のホームページリンク)
- companyAddress: Company address (会社の住所)
- company: Company or organization name (会社名)
- mobile: Mobile phone number (携帯番号)
- title: Job title or position - THIS IS VERY IMPORTANT (肩書き)
- department: Department name (部署)
- phone: Office phone number (電話番号)
- industry: Industry type based on the company (can be inferred)

Return ONLY a valid JSON object with these fields. If a field cannot be found, use null.`,
            },
            {
              role: "user",
              content: [
                { type: "text", text: "Please extract the business card information from this image." },
                { type: "image_url", image_url: { url: card.imageUrl, detail: "high" } },
              ],
            },
          ],
        });

        let extractedData: Record<string, string | null> = {};

        try {
          const rawContent = ocrResult.choices[0]?.message?.content || "{}";
          const content = typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            extractedData = JSON.parse(jsonMatch[0]);
          }
        } catch (e) {
          console.error("Failed to parse OCR result:", e);
        }

        // Update only OCR fields, preserve manual fields
        await updateBusinessCard(input.id, {
          name: extractedData.name ?? card.name,
          email: extractedData.email ?? card.email,
          companyWebsite: extractedData.companyWebsite ?? card.companyWebsite,
          companyAddress: extractedData.companyAddress ?? card.companyAddress,
          company: extractedData.company ?? card.company,
          mobile: extractedData.mobile ?? card.mobile,
          title: extractedData.title ?? card.title,
          department: extractedData.department ?? card.department,
          phone: extractedData.phone ?? card.phone,
          industry: extractedData.industry ?? card.industry,
        });

        return { success: true, ...extractedData };
      }),

    update: publicProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        companyWebsite: z.string().nullable().optional(),
        companyAddress: z.string().nullable().optional(),
        company: z.string().nullable().optional(),
        mobile: z.string().nullable().optional(),
        title: z.string().nullable().optional(),
        department: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        leadsResource: z.number().nullable().optional(),
        contactPerson: z.string().nullable().optional(),
        industry: z.string().nullable().optional(),
        currentStatus: z.string().nullable().optional(),
        concerns: z.string().nullable().optional(),
        lastFollowUpDate: z.string().nullable().optional(),
        nextFollowUpDate: z.string().nullable().optional(),
        meetingNotes: z.string().nullable().optional(),
        createdBy: z.string().nullable().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const updateData: Record<string, string | number | null | Date> = {};
        
        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.companyWebsite !== undefined) updateData.companyWebsite = data.companyWebsite;
        if (data.companyAddress !== undefined) updateData.companyAddress = data.companyAddress;
        if (data.company !== undefined) updateData.company = data.company;
        if (data.mobile !== undefined) updateData.mobile = data.mobile;
        if (data.title !== undefined) updateData.title = data.title;
        if (data.department !== undefined) updateData.department = data.department;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.leadsResource !== undefined) updateData.leadsResource = data.leadsResource;
        if (data.contactPerson !== undefined) updateData.contactPerson = data.contactPerson;
        if (data.industry !== undefined) updateData.industry = data.industry;
        if (data.currentStatus !== undefined) updateData.currentStatus = data.currentStatus;
        if (data.concerns !== undefined) updateData.concerns = data.concerns;
        if (data.lastFollowUpDate !== undefined) {
          updateData.lastFollowUpDate = data.lastFollowUpDate ? new Date(data.lastFollowUpDate) : null;
        }
        if (data.nextFollowUpDate !== undefined) {
          updateData.nextFollowUpDate = data.nextFollowUpDate ? new Date(data.nextFollowUpDate) : null;
        }
        if (data.meetingNotes !== undefined) updateData.meetingNotes = data.meetingNotes;
        if (data.createdBy !== undefined) updateData.createdBy = data.createdBy;

        const success = await updateBusinessCard(id, updateData);
        return { success };
      }),

    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteBusinessCard(input.id);
        return { success };
      }),
  }),
});

export type AppRouter = typeof appRouter;
