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
  deleteEvent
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

  event: router({
    // List all events (public - no login required)
    list: publicProcedure.query(async () => {
      return getAllEvents();
    }),

    // Create a new event (public)
    create: publicProcedure
      .input(z.object({ name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        const eventId = await createEvent({
          name: input.name,
        });
        return { id: eventId, name: input.name };
      }),

    // Delete an event (public)
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteEvent(input.id);
        return { success };
      }),
  }),

  businessCard: router({
    // List all business cards (public - everyone can see all cards)
    list: publicProcedure.query(async () => {
      return getAllBusinessCards();
    }),

    // Get a single business card by ID (public)
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return getBusinessCardById(input.id);
      }),

    // Upload image and extract business card info via OCR (public)
    upload: publicProcedure
      .input(z.object({
        imageBase64: z.string(),
        mimeType: z.string().default("image/jpeg"),
        leadsResource: z.number().nullable().optional(),
        createdBy: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        // Upload image to S3
        const buffer = Buffer.from(input.imageBase64, "base64");
        const ext = input.mimeType.split("/")[1] || "jpg";
        const fileKey = `business-cards/${nanoid()}/${nanoid()}.${ext}`;
        
        const { url: imageUrl } = await storagePut(fileKey, buffer, input.mimeType);

        // Use LLM with vision to extract business card info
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
                {
                  type: "text",
                  text: "Please extract the business card information from this image.",
                },
                {
                  type: "image_url",
                  image_url: {
                    url: imageUrl,
                    detail: "high",
                  },
                },
              ],
            },
          ],
        });

        // Parse OCR result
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
          // Extract JSON from the response (handle markdown code blocks)
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            extractedData = { ...extractedData, ...JSON.parse(jsonMatch[0]) };
          }
        } catch (e) {
          console.error("Failed to parse OCR result:", e);
        }

        // Save to database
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
          createdBy: input.createdBy ?? null,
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

    // Update business card info (public)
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

        const success = await updateBusinessCard(id, updateData);
        return { success };
      }),

    // Delete business card (public)
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteBusinessCard(input.id);
        return { success };
      }),
  }),
});

export type AppRouter = typeof appRouter;
