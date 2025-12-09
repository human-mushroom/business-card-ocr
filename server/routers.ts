import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { 
  createBusinessCard, 
  getBusinessCardsByUserId, 
  getBusinessCardById,
  updateBusinessCard, 
  deleteBusinessCard,
  createEvent,
  getEventsByUserId,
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
    // List all events for the current user
    list: protectedProcedure.query(async ({ ctx }) => {
      return getEventsByUserId(ctx.user.id);
    }),

    // Create a new event
    create: protectedProcedure
      .input(z.object({ name: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        const eventId = await createEvent({
          userId: ctx.user.id,
          name: input.name,
        });
        return { id: eventId, name: input.name };
      }),

    // Delete an event
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const success = await deleteEvent(input.id, ctx.user.id);
        return { success };
      }),
  }),

  businessCard: router({
    // List all business cards for the current user
    list: protectedProcedure.query(async ({ ctx }) => {
      return getBusinessCardsByUserId(ctx.user.id);
    }),

    // Get a single business card by ID
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return getBusinessCardById(input.id, ctx.user.id);
      }),

    // Upload image and extract business card info via OCR
    upload: protectedProcedure
      .input(z.object({
        imageBase64: z.string(),
        mimeType: z.string().default("image/jpeg"),
        eventId: z.number().nullable().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Upload image to S3
        const buffer = Buffer.from(input.imageBase64, "base64");
        const ext = input.mimeType.split("/")[1] || "jpg";
        const fileKey = `business-cards/${ctx.user.id}/${nanoid()}.${ext}`;
        
        const { url: imageUrl } = await storagePut(fileKey, buffer, input.mimeType);

        // Use LLM with vision to extract business card info
        const ocrResult = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are a business card OCR assistant. Extract the following information from the business card image:
- name: Full name of the person
- email: Email address
- phone: Phone number (mobile or office)
- title: Job title or position
- company: Company or organization name

Return ONLY a valid JSON object with these fields. If a field cannot be found, use null.
Example: {"name": "John Doe", "email": "john@example.com", "phone": "+81-90-1234-5678", "title": "CEO", "company": "Example Inc."}`,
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
          phone: null as string | null,
          title: null as string | null,
          company: null as string | null,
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
          userId: ctx.user.id,
          name: extractedData.name,
          email: extractedData.email,
          phone: extractedData.phone,
          title: extractedData.title,
          company: extractedData.company,
          eventId: input.eventId ?? null,
          imageUrl,
          imageKey: fileKey,
        });

        return {
          id: cardId,
          ...extractedData,
          imageUrl,
          eventId: input.eventId ?? null,
        };
      }),

    // Update business card info
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        title: z.string().nullable().optional(),
        company: z.string().nullable().optional(),
        notes: z.string().nullable().optional(),
        eventId: z.number().nullable().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const updateData: Record<string, string | number | null> = {};
        
        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.title !== undefined) updateData.title = data.title;
        if (data.company !== undefined) updateData.company = data.company;
        if (data.notes !== undefined) updateData.notes = data.notes;
        if (data.eventId !== undefined) updateData.eventId = data.eventId;

        const success = await updateBusinessCard(id, ctx.user.id, updateData);
        return { success };
      }),

    // Delete business card
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const success = await deleteBusinessCard(input.id, ctx.user.id);
        return { success };
      }),
  }),
});

export type AppRouter = typeof appRouter;
